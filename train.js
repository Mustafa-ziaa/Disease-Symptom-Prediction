const tf = require('@tensorflow/tfjs');
const fs = require('fs');
const csv = require('csv-parser');

const CSV_FILE = 'Final_Augmented_dataset_Diseases_and_Symptoms.csv';

async function trainModel() {
    const symptomsData = [];
    const diseasesData = [];
    const diseaseMap = {};
    let symptomNames = [];
    let diseaseCount = 0;

    console.log("⏳ جاري قراءة الملف الضخم... قد يستغرق ذلك دقيقة");

    fs.createReadStream(CSV_FILE)
        .pipe(csv())
        .on('headers', (headers) => {
            // استخراج أسماء الأعراض (كل الأعمدة ما عدا عمود diseases)
            symptomNames = headers.filter(h => h !== 'diseases');
            fs.writeFileSync('symptoms_list.json', JSON.stringify(symptomNames));
        })
        .on('data', (row) => {
            const diseaseName = row['diseases'];
            
            if (!(diseaseName in diseaseMap)) {
                diseaseMap[diseaseName] = diseaseCount++;
            }

            const rowSymptoms = symptomNames.map(name => Number(row[name]));
            symptomsData.push(rowSymptoms);
            diseasesData.push(diseaseMap[diseaseName]);
        })
        .on('end', async () => {
            console.log(`✅ تم تحميل ${symptomsData.length} سجل.`);

            const xs = tf.tensor2d(symptomsData);
            const ys = tf.oneHot(tf.tensor1d(diseasesData, 'int32'), diseaseCount);

            const model = tf.sequential();
            model.add(tf.layers.dense({ units: 128, activation: 'relu', inputShape: [symptomNames.length] }));
            model.add(tf.layers.dense({ units: 64, activation: 'relu' }));
            model.add(tf.layers.dense({ units: diseaseCount, activation: 'softmax' }));

            model.compile({ optimizer: 'adam', loss: 'categoricalCrossentropy', metrics: ['accuracy'] });

            console.log("🚀 بدأ التدريب الآن...");
            await model.fit(xs, ys, { epochs: 5, batchSize: 32 }); // قللنا الـ epochs للسرعة

            await model.save('file://./symptom_model');
            fs.writeFileSync('disease_map.json', JSON.stringify(diseaseMap));
            console.log("⭐ انتهى التدريب! الملفات جاهزة.");
        });
}

trainModel();