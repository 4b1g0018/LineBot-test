require('dotenv').config(); // 載入 .env 檔案
const express = require('express'); 
const line = require('@line/bot-sdk'); // 引入 LINE Bot SDK
const { channel } = require('node:diagnostics_channel');

const app = express();              
const port = 3000;       

//line
 const lineConfig = {
    

channelAccessToken: process.env.CHANNEL_ACCESS_TOKEN,

channelSecret: process.env.CHANNEL_SECRET }
const client = new line.Client(lineConfig); // 建立機器人的嘴巴


//line webhook
app.post('/webhook', line.middleware(lineConfig), async (req, res) => {
    // 先回傳line
    res.json({ status: 'success' });

    // 抓出 LINE 輸入
    const events = req.body.events;

    // 檢查有沒有東西
    if (events.length > 0) {
        const event = events[0];

        // 判斷：如果這是一個「文字訊息」
        if (event.type === 'message' && event.message.type === 'text') {
            
            const userText = event.message.text; // 拿取使用者說的話
            const replyToken = event.replyToken; // 拿取「回郵信封」
            
            let replyText = ""; //空字串 準備接收訊息

           // 🌟 判斷邏輯開始 🌟
            if (userText === "結算") {
                // 把你原本寫在 GET /summary 的邏輯搬過來
                let total = 0;
                let crjpay = 0;
                let lrppay = 0;

                sharedExpenses.forEach(function(expense){
                    total += expense.amount;
                    if(expense.payer === "crj"){
                        crjpay += expense.amount;
                    } else if (expense.payer === "lrp"){
                        lrppay += expense.amount;
                    }
                });
                
                const avg = total / 2 ;
                let resultMessage = "";
                
                if (crjpay < avg){
                    let owe = avg - crjpay;
                    resultMessage = `CRJ 需要給 Lrp $${owe} 元`;
                } else if (lrppay < avg){
                    let owe = avg - lrppay;
                    resultMessage = `Lrp 需要給 CRJ $${owe} 元`;
                } else { 
                    resultMessage = "尚無欠費";
                }

                // 組合結算報告
                replyText = `📊 【結算報告】\n總共花費: $${total}\n每人應付: $${avg}\nCRJ已付: $${crjpay}\nLrp已付: $${lrppay}\n💡 最終清算: ${resultMessage}`;

            } else if (userText.startsWith("記帳")) {
                // 如果開頭是「記帳」，我們就用空白鍵把字串切開
                // 例如 "記帳 crj 飲料 100" 會變成 ["記帳", "crj", "飲料", "100"]
                const parts = userText.split(" "); 
                
                if (parts.length === 4) {
                    const payer = parts[1]; // "crj" 或 "lrp"
                    const title = parts[2]; // "飲料"
                    const amount = parseInt(parts[3], 10); // 把字串 "100" 變成數字 100

                    // 存進資料庫
                    const newRecord = {
                        id: sharedExpenses.length + 1,
                        payer: payer,
                        title: title,
                        amount: amount
                    };
                    sharedExpenses.push(newRecord);
                    
                    replyText = `✅ 記帳成功！\n新增：${payer} 幫忙付了 ${title} $${amount}。輸入「結算」看最新帳單！`;
                } else {
                    replyText = "⚠️ 記帳格式錯誤！\n請輸入例如：\n記帳 crj 飲料 100\n記帳 lrp 星巴克 300";
                }

            } else {
                // 如果不是結算也不是記帳，就教他怎麼用
                replyText = `我不太懂「${userText}」的意思🤔\n請輸入「結算」或是使用「記帳 crj 晚餐 800」來記錄花費！`;
            }

            // 🌟 判斷邏輯結束 🌟

            // 把準備好的文字包裝起來，寄回去給手機
            const replyMessage = {
                type: 'text',
                text: replyText
            };

            try {
                await client.replyMessage(replyToken, replyMessage);
            } catch (error) {
                console.error("❌ 回覆失敗：", error);
            }
        }
    }
});
app.use(express.json());

//fake data
let sharedExpenses = [
    { 
        id: 1, 
        payer: "crj", // 誰付的錢
        title: "晚餐-壽司", // 買了什麼
        amount: 800       // 多少錢
    },
    { 
        id: 2, 
        payer: "lrp", 
        title: "電影票", 
        amount: 600       
    }
];
// api
app.get('/summary', (req, res) => {
    let total = 0;
    let crjpay = 0;
    let lrppay = 0;

    //loop count total 
    sharedExpenses.forEach(function(expense){
        total += expense.amount; //sum
        //who paper
        if(expense.payer === "crj"){
            crjpay += expense.amount;}
            else if (expense.payer === "lrp"){
                lrppay += expense.amount;}
    });
    // avg 
    const avg =  total / 2 ;
    //sum
    let resultmeassage ="";
    if (crjpay<avg){
        let owe = avg -crjpay;
        resultmeassage = `CRJ 需要給 Lrp $${owe} 元`}
        else if (lrppay<avg){
            let owe = avg - lrppay;
            resultmeassage = `Lrp 需要給 CRJ $${owe} 元`}
            else { resultmeassage = "尚無欠費"}
     // to json
     res.json({
        "總共花費":total,
        "每人應支付": avg,
        "crj已付" :crjpay,
        "lrp已付" : lrppay,
        "最終清算" : resultmeassage
      })
})

//add new post
app.post('/expenses',(req,res)=>{
    const newRecord =req.body;
    newRecord.id =  sharedExpenses.length + 1;
    sharedExpenses.push(newRecord);
    
    //record message
    res.json({
        "狀態": "成功",
        "訊息": "成功記帳！",
        "最新加入的資料": newRecord
    });
});




app.listen(port, () => {
    console.log(`LINE Bot 伺服器啟動囉！ http://localhost:${port}`);
});