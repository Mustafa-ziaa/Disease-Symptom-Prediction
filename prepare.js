const fs = require('fs');
const csv = require('csv-parser');

const CSV_FILE = 'Final_Augmented_dataset_Diseases_and_Symptoms.csv';
const knowledgeBase = {};

console.log("⏳ جاري تحليل البيانات وبناء قاعدة المعرفة...");

fs.createReadStream(CSV_FILE)
    .pipe(csv())
    .on('data', (row) => {
        const disease = row['diseases'];
        if (!knowledgeBase[disease]) {
            knowledgeBase[disease] = { count: 0, symptoms: {} };
        }
        
        knowledgeBase[disease].count++;
        
        // نمر على كل الأعمدة لنعرف أي عرض موجود (1)
        for (let key in row) {
            if (key !== 'diseases' && row[key] === '1') {
                knowledgeBase[disease].symptoms[key] = (knowledgeBase[disease].symptoms[key] || 0) + 1;
            }
        }
    })
    .on('end', () => {
        // حساب الاحتمالات لكل مرض
        for (let disease in knowledgeBase) {
            const total = knowledgeBase[disease].count;
            for (let s in knowledgeBase[disease].symptoms) {
                knowledgeBase[disease].symptoms[s] /= total; // نسبة ظهور العرض مع هذا المرض
            }
        }
        fs.writeFileSync('knowledge_base.json', JSON.stringify(knowledgeBase));
        console.log("✅ تم بناء قاعدة المعرفة! الملف جاهز الآن.");
    });