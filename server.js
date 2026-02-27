const express = require('express'); 
const app = express();              
const port = 3000;                  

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