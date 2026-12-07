
import { searchProducts } from "./handlers/productHandlers";
import { productSearchSchema } from "./schemas/productSchemas";

export const toolRegistry = {
    searchProducts:{
        schema:productSearchSchema,
        handler:searchProducts
    }
};
