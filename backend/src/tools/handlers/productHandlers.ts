import Product from "../../models/product.model";
import Category from "../../models/category.model";
import Brand from "../../models/brand.model";
import Varient from "../../models/productVariant.model";
import { Inventory } from "../../models/Inventory.model";
import type { ProductSearchArgs } from "../schemas/productSchemas";

const escapeRegex = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const categoryMapping: Record<string, string> = {
  mobile: "mobiles",
  phone: "mobiles",
  phones: "mobiles",
  smartphone: "mobiles",
  smartphones: "mobiles",
  laptop: "laptops",
  tv: "televisions",
  television: "televisions",
  headphone: "headphones",
  electronic: "electronics",
};

export const searchProducts = async (args: ProductSearchArgs) => {
  const { category, brand, keyword, minBudget, maxBudget, inStock, limit } =
    args;

  const filter: Record<string, unknown> = {
    isActive: true,
  };

  if (category) {
    const normalizedCategory = category.trim().toLowerCase();

    const categorySlug = Object.hasOwn(categoryMapping, normalizedCategory)
      ? categoryMapping[normalizedCategory]
      : normalizedCategory;

    const categoryData = await Category.findOne({
      slug: categorySlug,
      isActive: true,
    })
      .select("_id")
      .lean();

    if (!categoryData) {
      return [];
    }

    const childCategories = await Category.find({
      parentCategory: categoryData._id,
      isActive: true,
    })
      .select("_id")
      .lean();

    filter.category = {
      $in: [categoryData._id, ...childCategories.map((cat) => cat._id)],
    };
  } else {
    const activeCategories = await Category.find({
      isActive: true,
    })
      .select("_id")
      .lean();

    filter.category = {
      $in: activeCategories.map((cat) => cat._id),
    };
  }

  if (brand) {
    const normalizedBrand = brand.trim().toLowerCase();

    const brandData = await Brand.findOne({
      slug: normalizedBrand,
      isActive: true,
    })
      .select("_id")
      .lean();

    if (!brandData) {
      return [];
    }

    filter.brand = brandData._id;
  } else {
    const activeBrands = await Brand.find({
      isActive: true,
    })
      .select("_id")
      .lean();

    filter.brand = {
      $in: activeBrands.map((item) => item._id),
    };
  }

  if (keyword) {
    filter.name = {
      $regex: escapeRegex(keyword),
      $options: "i",
    };
  }

  const variantFilter: Record<string, unknown> = {
    isActive: true,
  };

  const priceFilter: Record<string, number> = {};

  if (minBudget !== undefined) {
    priceFilter.$gte = minBudget;
  }

  if (maxBudget !== undefined) {
    priceFilter.$lte = maxBudget;
  }

  if (Object.keys(priceFilter).length > 0) {
    variantFilter.price = priceFilter;
  }

  const products = await Product.find(filter)
    .select("_id name slug description category brand")
    .populate("category", "name slug")
    .populate("brand", "name slug")
    .sort({ createdAt: -1, _id: -1 })
    .lean();

  if (products.length === 0) {
    return [];
  }

  const productIds = products.map((product) => product._id);

  const variants = await Varient.find({
    ...variantFilter,
    product: {
      $in: productIds,
    },
  })
    .select("_id product sku attributes price comparedAt")
    .lean();

  if (variants.length === 0) {
    return [];
  }

  const variantIds = variants.map((variant) => variant._id);

  const inventories = await Inventory.find({
    varient: {
      $in: variantIds,
    },
  })
    .select("varient quantity reservedQuantity")
    .lean();

  const inventoryMap = new Map(
    inventories.map((inventory) => [
      inventory.varient.toString(),
      Math.max(0, inventory.quantity - inventory.reservedQuantity),
    ]),
  );

  const variantsWithStock = variants.map((variant) => {
    const availableStock = inventoryMap.get(variant._id.toString()) ?? 0;

    return {
      ...variant,
      availableStock,
      inStock: availableStock > 0,
    };
  });

  const filteredVariants = variantsWithStock.filter((variant) => {
    if (inStock === true) {
      return variant.inStock;
    }

    return true;
  });

  const results = products
    .map((product) => ({
      ...product,
      variants: filteredVariants.filter(
        (variant) => variant.product.toString() === product._id.toString(),
      ),
    }))
    .filter((product) => product.variants.length > 0)
    .slice(0, limit);

  return results;
};
