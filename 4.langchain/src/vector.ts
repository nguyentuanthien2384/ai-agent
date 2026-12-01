import "dotenv/config";
import { ChatOpenAI, OpenAIEmbeddings } from "@langchain/openai";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { StringOutputParser } from "@langchain/core/output_parsers";
import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { Chroma } from "@langchain/community/vectorstores/chroma";

//Quá trình 1: Nạp dữ liệu vào vector db
const initData = async () => {
    const pdfLoader = new PDFLoader(import.meta.dirname + '/data/chinh_sach_cong_ty.pdf', {
        splitPages: true
    });
    const pdfDocs = await pdfLoader.load();

    const splitter = new RecursiveCharacterTextSplitter({
        chunkSize: 120,
        chunkOverlap: 20
    });

    const chunks = await splitter.splitDocuments(pdfDocs);

    const cleanChunks = chunks.map((doc) => {
        const newMetadata = {
            ...doc.metadata
        }

        delete newMetadata.pdf;

        return {
            ...doc,
            metadata: newMetadata
        }
    })

    const embedder = new OpenAIEmbeddings({
        model: "text-embedding-3-small",
        configuration: {
            baseURL: "https://platform.beeknoee.com/v1"
        },
    });

    await Chroma.fromDocuments(cleanChunks, embedder, {
        collectionName: "hr-policies-2026"
    });

    console.log('Nạp dữ liệu thành công');

}
// initData();

const getDocumentFromCollection = async () => {
    const embedder = new OpenAIEmbeddings({
        model: "text-embedding-3-small",
        configuration: {
            baseURL: "https://platform.beeknoee.com/v1"
        },
    });

    const vectorStores = await Chroma.fromExistingCollection(embedder, {
        collectionName: 'hr-policies-2026'
    });

    const data = await vectorStores.collection!.get();
    console.log(data);

}

// getDocumentFromCollection();

//Quá trình 2: Truy vấn
const run = async () => {
    const embedder = new OpenAIEmbeddings({
        model: "text-embedding-3-small",
        configuration: {
            baseURL: "https://platform.beeknoee.com/v1"
        },
    });

    const vectorStores = await Chroma.fromExistingCollection(embedder, {
        collectionName: 'hr-policies-2026'
    });

    const data = await vectorStores.similaritySearch("Mới thử việc thu nhập thế nào?");

    console.log(data);

}
run();