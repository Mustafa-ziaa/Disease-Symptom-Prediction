const express = require('express');
const fs = require('fs');
const cors = require('cors');

const app = express();
app.use(express.json());
app.use(cors());

const knowledgeBase = JSON.parse(fs.readFileSync('knowledge_base.json'));

const { translate } = require('google-translate-api-x');

async function translateResult(text) {
    try {
        const res = await translate(text, { to: 'ar' });
        return res.text;
    } catch (err) {
        return text;
    }
}

app.post('/v1/predict', async (req, res) => {
    const userSymptoms = req.body.symptoms;
    let results = [];

    for (let disease in knowledgeBase) {
        let score = 0;
        const diseaseSymptoms = knowledgeBase[disease].symptoms;

        userSymptoms.forEach(s => {
            if (diseaseSymptoms[s]) {
                score += diseaseSymptoms[s];
            }
        });

        if (score > 0) {
            score = score * 100;
            results.push({ disease, score: parseFloat(score.toFixed(2)) });
        }
    }

    const sliceResult = results.slice(0,5);
    
    for (let item of sliceResult) {
        item.disease = await translateResult(item.disease); 
    }

    results.sort((a, b) => b.score - a.score);

    res.json({
        top_prediction: results.length > 0 ? results[0].disease : "لم يتم العثور على تشخيص مطابق",
        details: sliceResult
    });
});

app.get('/v1/symptoms', (req, res) => {
    const firstDisease = Object.keys(knowledgeBase)[0];
    const towinsDisease = Object.keys(knowledgeBase)[1];
    const allSymptomsfirstDisease = Object.keys(knowledgeBase[firstDisease].symptoms);
    const allSymptomstowinsDisease = Object.keys(knowledgeBase[towinsDisease].symptoms);
    //res.json(allSymptomsfirstDisease, allSymptomstowinsDisease);
    res.json(knowledgeBase);
});

app.get('/v2/symptoms', (req, res) => {
    const TOP_N = 4; 
    const allUniqueTopSymptoms = new Set();
    const topSymptomsPerDisease = {};

    for (const disease in knowledgeBase) {
        const symptoms = knowledgeBase[disease].symptoms;
        const sortedTopSymptoms = Object.entries(symptoms)
            .sort((a, b) => b[1] - a[1])
            .slice(0, TOP_N)
            .map(item => item[0]); 
        
        topSymptomsPerDisease[disease] = sortedTopSymptoms;
        sortedTopSymptoms.forEach(s => allUniqueTopSymptoms.add(s));
    }

    res.json({
        total_unique_symptoms: allUniqueTopSymptoms.size,
        symptoms_list: Array.from(allUniqueTopSymptoms), 
        mapped_by_disease: topSymptomsPerDisease 
    });
});

app.listen(3000, () => console.log("server is listining on port: 3000"));