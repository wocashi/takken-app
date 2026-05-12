const fs = require('fs');
const path = require('path');

const contentDir = path.join(__dirname, 'notion_exports', 'content');
const files = fs.readdirSync(contentDir).filter(f => f.endsWith('.md'));

let fourChoice = [];
let trueFalse = [];
let idCounter = 100;

files.forEach(file => {
    const text = fs.readFileSync(path.join(contentDir, file), 'utf8');
    
    // Split by "## 問" or "## Q"
    const blocks = text.split(/\n##\s*(?:問|Q)\d+/).slice(1); 
    
    blocks.forEach(block => {
        let lines = block.split('\n').map(l => l.trim()).filter(l => l);
        
        let questionLines = [];
        let options = [];
        let answerStr = "";
        let explanationLines = [];
        
        let state = 'question';
        let isTrueFalseDirect = false;
        
        for (let i = 0; i < lines.length; i++) {
            let line = lines[i];
            
            // Check for true/false direct format
            if (line.includes('○か×か？')) {
                isTrueFalseDirect = true;
                options = ["〇", "×"];
                state = 'answer_search';
                continue;
            }
            
            // Matches A., B., C., - A., - B. or A． B． etc
            if (line.match(/^(?:-\s*)?[A-EＡ-Ｅ][．\.]/)) {
                state = 'options';
                options.push(line.replace(/^(?:-\s*)?[A-EＡ-Ｅ][．\.]\s*/, ''));
            } 
            else if (line.includes('答え：') || line.includes('正解：') || (state === 'answer_search' && line.match(/\*\*[○××〇]/))) {
                state = 'answer';
                if (isTrueFalseDirect && line.match(/\*\*[○××〇]/)) {
                    answerStr = line.match(/\*\*[○××〇]/)[0].replace(/\*\*/g, '');
                    // extract explanation from the same line if any
                    let explPart = line.replace(/\*\*[○××〇].*?\*\*/, '').trim();
                    if(explPart) explanationLines.push(explPart);
                } else {
                    answerStr = line.replace(/\*+/g, '').replace(/- 💡 /, '');
                }
            } 
            else if (state === 'question' && !line.includes('💡 答えと解説を見る')) {
                if (!line.startsWith('（') && !line.endsWith('）')) {
                    questionLines.push(line.replace(/\*+/g, ''));
                }
            } 
            else if (state === 'answer' || state === 'explanation') {
                if (!line.includes('**解説**') && !line.includes('💡 答えと解説')) {
                    explanationLines.push(line.replace(/\*+/g, ''));
                }
            }
        }
        
        if (options.length === 0 || !answerStr) return; 
        
        let questionText = questionLines.join('\n');
        let explanation = explanationLines.join('\n');
        
        let answerIndex = 0;
        if (isTrueFalseDirect) {
            if (answerStr.includes('○') || answerStr.includes('〇')) answerIndex = 0;
            else answerIndex = 1; // ×
        } else {
            let answerMatch = answerStr.match(/[A-DＡ-Ｄ]/);
            if (answerMatch) {
                let charCode = answerMatch[0].charCodeAt(0);
                if (charCode >= 65297) { // Fullwidth A
                    answerIndex = charCode - 65297;
                } else {
                    answerIndex = charCode - 65;
                }
            } else if (answerStr.includes('○') || answerStr.includes('〇')) {
                answerIndex = 0;
            } else if (answerStr.includes('×') || answerStr.includes('x')) {
                answerIndex = 1;
            }
        }
        
        let category = "宅建業法"; 
        if (file.includes('権利関係')) category = "権利関係";
        if (file.includes('法令上の制限')) category = "法令上の制限";
        
        let qObj = {
            id: `notion_${idCounter++}`,
            category: category,
            question: questionText,
            options: options,
            answer: answerIndex,
            explanation: `【正解】\n${isTrueFalseDirect ? (answerIndex===0?'〇':'×') : answerStr}\n\n【解説】\n${explanation}`
        };
        
        if (options.length >= 3) {
            fourChoice.push(qObj);
        } else if (options.length === 2) {
            trueFalse.push(qObj);
        }
    });
});

fs.writeFileSync('parsed_data.json', JSON.stringify({ fourChoice, trueFalse }, null, 2));
console.log(`Parsed ${fourChoice.length} four-choice and ${trueFalse.length} true-false questions.`);
