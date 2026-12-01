import "dotenv/config";
import { ChatOpenAI } from "@langchain/openai";

const testConnection = async () => {
    const model = new ChatOpenAI({
        model: "glm-4.5-flash",
        configuration: {
            baseURL: "https://platform.beeknoee.com/v1"
        },
        temperature: 0.7
    });
    try {
        const response = await model.invoke("Hãy đưa 1 lời chào tới khóa học AI Agent");
        console.log(response.content);
    } catch (error) {
        console.log(error);

    }

}

testConnection();