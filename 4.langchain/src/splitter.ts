import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
const run = async () => {
    const pdfLoader = new PDFLoader(import.meta.dirname + '/data/chinh_sach_cong_ty.pdf', {
        splitPages: true
    });
    const pdfDocs = await pdfLoader.load();

    const splitter = new RecursiveCharacterTextSplitter({
        chunkSize: 120,
        chunkOverlap: 20
    });

    const chunks = await splitter.splitText(pdfDocs[4]?.pageContent!);

    console.log(chunks.length);

}

run();