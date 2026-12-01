import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { TextLoader } from "@langchain/classic/document_loaders/fs/text";
const run = async () => {
    // const pdfLoader = new PDFLoader(import.meta.dirname + '/data/chinh_sach_cong_ty.pdf', {
    //     splitPages: true
    // });
    // const pdfDocs = await pdfLoader.load();
    // console.log(pdfDocs[4]);

    // const textLoader = new TextLoader(import.meta.dirname + '/data/data.txt');
    // const textDocs = await textLoader.load();
    // console.log(textDocs);

}

run();