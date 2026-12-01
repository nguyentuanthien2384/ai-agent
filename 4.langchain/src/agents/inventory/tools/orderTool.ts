import { tool } from "@langchain/core/tools";
import z from "zod";

export const getStockCountTool = tool(
    async ({ itemSku }) => {
        if (itemSku === "IPHONE17") {
            return JSON.stringify({
                stock: 1, status: "Còn hàng"
            })
        }
        return JSON.stringify({
            stock: 0, status: "Hết hàng"
        })
    },
    {
        name: "get_stock_count",
        description: "Dùng để kiểm tra số lượng hàng hóa còn lại trong kho dựa trên mã SKU của sản phẩm",
        schema: z.object({
            itemSku: z.string().describe("Mã SKU viết hoa của sản phẩm")
        })
    }
)