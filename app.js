class TakkenApp {
    constructor() {
        this.currentMode = null; // 'fourChoice', 'trueFalse'
        this.isReviewMode = false;
        this.currentQuestions = [];
        this.currentQuestionIndex = 0;
        this.score = 0;
        
        // Load wrong answers from local storage
        this.wrongAnswers = JSON.parse(localStorage.getItem('takkenWrongAnswers')) || {};
        
        // DOM Elements
        this.screens = {
            home: document.getElementById('home-screen'),
            quiz: document.getElementById('quiz-screen'),
            result: document.getElementById('result-screen')
        };
        
        this.ui = {
            category: document.getElementById('q-category'),
            questionText: document.getElementById('question-text'),
            optionsContainer: document.getElementById('options-container'),
            feedbackContainer: document.getElementById('feedback-container'),
            feedbackIcon: document.getElementById('feedback-icon'),
            feedbackTitle: document.getElementById('feedback-title'),
            explanationText: document.getElementById('explanation-text'),
            currentQNum: document.getElementById('current-q-num'),
            totalQNum: document.getElementById('total-q-num'),
            progressBar: document.getElementById('progress-bar'),
            nextBtn: document.getElementById('next-btn'),
            reviewBtn: document.getElementById('review-btn'),
            reviewActionContainer: document.getElementById('review-action-container')
        };

        this.init();
    }

    init() {
        this.updateReviewButtonVisibility();
    }

    updateReviewButtonVisibility() {
        const hasWrongAnswers = Object.keys(this.wrongAnswers).length > 0;
        if (hasWrongAnswers) {
            this.ui.reviewBtn.classList.remove('hidden');
        } else {
            this.ui.reviewBtn.classList.add('hidden');
        }
    }

    saveWrongAnswer(questionObj, mode) {
        this.wrongAnswers[questionObj.id] = { mode: mode, id: questionObj.id };
        localStorage.setItem('takkenWrongAnswers', JSON.stringify(this.wrongAnswers));
        this.updateReviewButtonVisibility();
    }

    removeWrongAnswer(questionObj) {
        if (this.wrongAnswers[questionObj.id]) {
            delete this.wrongAnswers[questionObj.id];
            localStorage.setItem('takkenWrongAnswers', JSON.stringify(this.wrongAnswers));
            this.updateReviewButtonVisibility();
        }
    }

    showScreen(screenName) {
        Object.values(this.screens).forEach(screen => screen.classList.remove('active'));
        this.screens[screenName].classList.add('active');
    }

    startQuiz(mode) {
        this.isReviewMode = false;
        this.currentMode = mode;
        // Deep copy questions to avoid modifying original data
        this.currentQuestions = quizData[mode].map(q => ({...q, sourceMode: mode}));
        // Shuffle questions
        this.currentQuestions.sort(() => Math.random() - 0.5);
        this.currentQuestionIndex = 0;
        this.score = 0;
        
        this.showScreen('quiz');
        this.loadQuestion();
    }

    startReview() {
        this.isReviewMode = true;
        this.currentQuestions = [];
        
        // Build question list from wrong answers
        for (const [qId, data] of Object.entries(this.wrongAnswers)) {
            const modeArray = quizData[data.mode];
            if (modeArray) {
                const q = modeArray.find(item => item.id === qId);
                if (q) {
                    this.currentQuestions.push({...q, sourceMode: data.mode});
                } else {
                    // Clean up invalid IDs if data was removed
                    this.removeWrongAnswer({id: qId});
                }
            }
        }
        
        if (this.currentQuestions.length === 0) {
            alert('間違えた問題はありません！');
            this.updateReviewButtonVisibility();
            return;
        }

        // Shuffle questions for review
        this.currentQuestions.sort(() => Math.random() - 0.5);
        this.currentQuestionIndex = 0;
        this.score = 0;
        
        this.showScreen('quiz');
        this.loadQuestion();
    }

    loadQuestion() {
        const q = this.currentQuestions[this.currentQuestionIndex];
        const renderMode = q.sourceMode; // Use the mode the question originally came from
        
        // Update UI
        this.ui.currentQNum.textContent = this.currentQuestionIndex + 1;
        this.ui.totalQNum.textContent = this.currentQuestions.length;
        this.ui.progressBar.style.width = `${((this.currentQuestionIndex) / this.currentQuestions.length) * 100}%`;
        
        this.ui.category.textContent = q.category;
        
        if (this.isReviewMode) {
            this.ui.category.textContent = `復習: ${q.category}`;
            this.ui.category.style.backgroundColor = 'rgba(239, 68, 68, 0.1)';
            this.ui.category.style.color = 'var(--danger)';
        } else {
            this.ui.category.style.backgroundColor = 'rgba(16, 185, 129, 0.1)';
            this.ui.category.style.color = 'var(--secondary)';
        }

        this.ui.questionText.textContent = q.question;
        
        // Reset containers
        this.ui.optionsContainer.innerHTML = '';
        this.ui.feedbackContainer.classList.add('hidden');
        
        // Add specific class for True/False layout
        if (renderMode === 'trueFalse') {
            this.ui.optionsContainer.className = 'options-container tf-options';
        } else {
            this.ui.optionsContainer.className = 'options-container';
        }

        // Render Options
        q.options.forEach((optText, index) => {
            const btn = document.createElement('button');
            btn.className = 'option-btn';
            
            // Add a prefix for 4-choice (1., 2., 3., 4.)
            if (renderMode === 'fourChoice') {
                btn.innerHTML = `<strong>${index + 1}.</strong> ${optText}`;
            } else {
                btn.textContent = optText;
            }
            
            btn.onclick = () => this.selectOption(index, btn, renderMode);
            this.ui.optionsContainer.appendChild(btn);
        });
    }

    selectOption(selectedIndex, buttonElement, renderMode) {
        const q = this.currentQuestions[this.currentQuestionIndex];
        const isCorrect = selectedIndex === q.answer;
        
        // Disable all buttons
        const allButtons = this.ui.optionsContainer.querySelectorAll('.option-btn');
        allButtons.forEach(btn => btn.disabled = true);
        
        // Add classes
        if (isCorrect) {
            buttonElement.classList.add('correct');
            this.score++;
            // Remove from wrong answers if answered correctly in review mode
            if (this.isReviewMode) {
                this.removeWrongAnswer(q);
            }
        } else {
            buttonElement.classList.add('wrong');
            allButtons[q.answer].classList.add('correct'); // Show correct answer
            // Save to wrong answers
            this.saveWrongAnswer(q, renderMode);
        }

        // Format explanation with stylish badges and paragraphs
        let explanationHtml = q.explanation;
        explanationHtml = explanationHtml.replace(/【正解】/g, '<div class="expl-badge badge-success">正解</div>');
        explanationHtml = explanationHtml.replace(/【解説】/g, '<div class="expl-badge badge-info">解説</div>');
        
        explanationHtml = explanationHtml.split('\n')
            .filter(p => p.trim() !== '')
            .map(p => {
                if (p.includes('<div class="expl-badge')) return p;
                return `<p>${p}</p>`;
            }).join('');

        this.showFeedback(isCorrect, explanationHtml);
    }

    showFeedback(isCorrect, explanationHtml) {
        this.ui.feedbackContainer.classList.remove('hidden');
        
        if (isCorrect) {
            this.ui.feedbackIcon.className = 'feedback-icon correct fa-solid fa-circle-check';
            this.ui.feedbackTitle.textContent = '正解！';
            this.ui.feedbackTitle.style.color = 'var(--success)';
        } else {
            this.ui.feedbackIcon.className = 'feedback-icon wrong fa-solid fa-circle-xmark';
            this.ui.feedbackTitle.textContent = '不正解...';
            this.ui.feedbackTitle.style.color = 'var(--danger)';
        }
        
        this.ui.explanationText.innerHTML = explanationHtml;

        // Update Next button text if last question
        if (this.currentQuestionIndex === this.currentQuestions.length - 1) {
            this.ui.nextBtn.textContent = '結果を見る';
        } else {
            this.ui.nextBtn.textContent = '次の問題へ';
        }
    }

    nextQuestion() {
        this.currentQuestionIndex++;
        
        if (this.currentQuestionIndex < this.currentQuestions.length) {
            this.loadQuestion();
            window.scrollTo(0, 0); // Scroll to top for new question
        } else {
            this.showResult();
        }
    }

    showResult() {
        this.showScreen('result');
        document.getElementById('score-value').textContent = this.score;
        document.getElementById('score-total-value').textContent = this.currentQuestions.length;
        
        const percentage = this.score / this.currentQuestions.length;
        const msgEl = document.getElementById('result-message');
        
        if (percentage === 1) {
            msgEl.textContent = 'パーフェクト！素晴らしいですね。';
        } else if (percentage >= 0.7) {
            msgEl.textContent = 'よくできました！合格圏内ですね。';
        } else {
            msgEl.textContent = '解説をよく読んで、次は満点を目指しましょう！';
        }

        // Show/hide review button on result screen based on remaining wrong answers
        const hasWrongAnswers = Object.keys(this.wrongAnswers).length > 0;
        if (hasWrongAnswers && !this.isReviewMode) {
            this.ui.reviewActionContainer.classList.remove('hidden');
        } else {
            this.ui.reviewActionContainer.classList.add('hidden');
        }
    }

    goHome() {
        this.updateReviewButtonVisibility();
        this.showScreen('home');
        window.scrollTo(0, 0);
    }
}

// Initialize App
const app = new TakkenApp();
