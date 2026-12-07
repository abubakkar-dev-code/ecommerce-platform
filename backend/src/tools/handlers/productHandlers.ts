import Product from "../../models/product.model";
import Category from "../../models/category.model";
import Brand from "../../models/brand.model";
import type { ProductSearchArgs } from "../schemas/productSchemas";

const escapeRegex = (value: string) => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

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
  const { category, brand, keyword, limit } = args;

  const filter: Record<string, unknown> = {
    isActive: true,
  };

  // 1. Category filtering
  if (category) {
    const normalizedCategory = category.trim().toLowerCase();

    const categorySlug =
      categoryMapping[normalizedCategory] ?? normalizedCategory;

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

    const categoryIds = [
      categoryData._id,
      ...childCategories.map((cat) => cat._id),
    ];

    filter.category = {
      $in: categoryIds,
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

  // 2. Brand filtering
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

  // 3. Keyword filtering
  if (keyword) {
    filter.name = {
      $regex: escapeRegex(keyword),
      $options: "i",
    };
  }

  // 4. Fetch matching products
  const products = await Product.find(filter)
    .select("_id name slug description category brand")
    .populate("category", "name slug")
    .populate("brand", "name slug")
    .sort({ createdAt: -1, _id: -1 })
    .limit(limit)
    .lean();

  return products;
};
