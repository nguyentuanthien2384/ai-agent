//Công đoạn 1: Tiếp nhận review của khách hàng -> Phân tích xem khách hàng đang khen hay chê và dịch sang Tiếng Anh
//Công đoạn 2: Lấy kết quả Tiếng Anh -> Soạn email trả lời phù hợp

import "dotenv/config";
import { ChatOpenAI } from "@langchain/openai";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { StringOutputParser } from "@langchain/core/output_parsers";
import { RunnableMap } from "@langchain/core/runnables";
const run = async () => {
    const model = new ChatOpenAI({
        model: "glm-4.5-flash",
        configuration: {
            baseURL: "https://platform.beeknoee.com/v1"
        },
        temperature: 0.7
    });

    const parser = new StringOutputParser();

    //1.

    const promptAnalysis = ChatPromptTemplate.fromMessages([
        [
            'system',
            'Bạn là chuyên gia phân tích dữ liệu. Hãy đọc bình luận của khách hàng, phân tích xem nó là tiêu cực hay tích cực. Sau đó dịch tóm tắt lý do sang Tiếng Anh. Định dạng đầu ra: [Tâm trạng] - [Lý do bằng Tiếng Anh]'
        ],
        [
            "human",
            "Bình liaanj: {review_content}"
        ]
    ]);

    const analysisChain = promptAnalysis.pipe(model).pipe(parser);


    //2.
    const promptEmail = ChatPromptTemplate.fromMessages([
        [
            'system',
            'Bạn là quản lý CSKH của cửa hàng. Nhiệm vụ của bạn là soạn email phản hồi cho khách dựa vào tâm trạng'
        ],
        [
            "human",
            "Dựa trên kết quả phân tích tâm trạng bằng Tiếng Anh: {analysis_result}, hãy soạn 1 email bằng Tiếng Việt để phản hồi khách. Nếu tiêu cực, hãy xin lỗi chân thành và tặng mã giảm giá SALE30. Nếu tích cực, hãy cảm ơn và mời họ quay lại."
        ]
    ]);

    const emailChain = promptEmail.pipe(model).pipe(parser);

    //Nối
    const chain = RunnableMap.from({
        analysis_result: analysisChain,
    }).pipe(emailChain);

    const result = await chain.invoke({
        review_content: "Sản phẩm đúng như quảng cáo, đóng gói cẩn thận"
    });

    console.log(result);

}
run();