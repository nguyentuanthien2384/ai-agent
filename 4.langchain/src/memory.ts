import "dotenv/config";
import { ChatOpenAI } from "@langchain/openai";
import { ChatPromptTemplate, MessagesPlaceholder } from "@langchain/core/prompts";
import { StringOutputParser } from "@langchain/core/output_parsers";
import { RunnableConfig, RunnablePassthrough, } from "@langchain/core/runnables";
import { InMemoryChatMessageHistory } from "@langchain/core/chat_history";

const run = async () => {
    const model = new ChatOpenAI({
        model: "glm-4.5-flash",
        configuration: {
            baseURL: "https://platform.beeknoee.com/v1"
        },
        temperature: 0.7
    });

    const promptTemplate = ChatPromptTemplate.fromMessages([
        [
            'system',
            "Bạn là AI Agent tư vấn khách hàng thân thiện"
        ],
        new MessagesPlaceholder("chat_history"),
        [
            'human',
            '{user_input}'
        ]
    ]);

    const coreChain = promptTemplate.pipe(model).pipe(new StringOutputParser());

    const messageHistoryStore = {} as any

    // const chainWithMemory = new RunnableWithMessageHistory({
    //     runnable: coreChain,
    //     getMessageHistory: async (sessionId) => {
    //         if (!messageHistoryStore[sessionId]) {
    //             messageHistoryStore[sessionId] = new InMemoryChatMessageHistory()
    //         }

    //         return messageHistoryStore[sessionId]
    //     },
    //     inputMessagesKey: "user_input",
    //     historyMessagesKey: "chat_history"
    // });
    const chainWithMemory = RunnablePassthrough.assign({
        chat_history: async (input: any, config?: RunnableConfig) => {
            const sessionId = config?.configurable?.sessionId;
            if (!sessionId) {
                return [];
            }

            if (!messageHistoryStore[sessionId]) {
                messageHistoryStore[sessionId] = new InMemoryChatMessageHistory()
            }

            return await messageHistoryStore[sessionId].getMessages();
        }
    }).pipe(coreChain);

    //Test
    const addHistory = async (userInput: string, resonse: string, sessionId: string) => {
        const history = messageHistoryStore[sessionId] as InMemoryChatMessageHistory;
        if (history) {
            await history.addUserMessage(userInput);
            await history.addAIMessage(resonse);
        }
    }

    const config1 = {
        configurable: {
            sessionId: "phong_chat_01"
        }
    };
    console.log(`Lượt 1 của phòng chat 01`);

    const response1 = await chainWithMemory.invoke({
        user_input: "Chào bạn, mình tên là An. Mình đang cần 1 chiếc tai nghe chống ồn",
    }, config1);
    console.log(`AI trả lời phòng chat 1`, response1);

    await addHistory("Chào bạn, mình tên là An. Mình đang cần 1 chiếc tai nghe chống ồn", response1, "phong_chat_01");

    const response1Next = await chainWithMemory.invoke({
        user_input: "Tên tôi là gì? và tôi đang có nhu cầu mua sản phẩm gì?",
    }, config1);
    console.log(`AI trả lời phòng chat 1`, response1Next);

    await addHistory("Tên tôi là gì? và tôi đang có nhu cầu mua sản phẩm gì?", response1Next, "phong_chat_01");

    // const config2 = {
    //     configurable: {
    //         sessionId: "phong_chat_02"
    //     }
    // };
    // console.log(`Lượt 1 của phòng chat 02`);

    // const response2 = await chainWithMemory.invoke({
    //     user_input: "Shop có bán bàn phím cơ không?",
    // }, config2);

    // console.log(`AI trả lời phòng chat 2`, response2);

    // console.log(`Lượt 2 của phòng chat 01`);
    // const response1Next = await chainWithMemory.invoke({
    //     user_input: "Tên tôi là gì? và tôi đang có nhu cầu mua sản phẩm gì?",
    // }, config1);
    // console.log(`AI trả lời phòng chat 1`, response1Next);
}

run();