class TakkenApp {
    constructor() {
        this.currentMode = null;
        this.currentQuestions = [];
        this.currentQuestionIndex = 0;
        this.score = 0;
        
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
            nextBtn: document.getElementById('next-btn')
        };
    }

    showScreen(screenName) {
        Object.values(this.screens).forEach(screen => screen.classList.remove('active'));
        this.screens[screenName].classList.add('active');
    }

    startQuiz(mode) {
        this.currentMode = mode;
        this.currentQuestions = [...quizData[mode]];
        // Shuffle questions
        this.currentQuestions.sort(() => Math.random() - 0.5);
        this.currentQuestionIndex = 0;
        this.score = 0;
        
        this.showScreen('quiz');
        this.loadQuestion();
    }

    loadQuestion() {
        const q = this.currentQuestions[this.currentQuestionIndex];
        
        // Update UI
        this.ui.currentQNum.textContent = this.currentQuestionIndex + 1;
        this.ui.totalQNum.textContent = this.currentQuestions.length;
        this.ui.progressBar.style.width = `${((this.currentQuestionIndex) / this.currentQuestions.length) * 100}%`;
        
        this.ui.category.textContent = q.category;
        this.ui.questionText.textContent = q.question;
        
        // Reset containers
        this.ui.optionsContainer.innerHTML = '';
        this.ui.feedbackContainer.classList.add('hidden');
        
        // Add specific class for True/False layout
        if (this.currentMode === 'trueFalse') {
            this.ui.optionsContainer.className = 'options-container tf-options';
        } else {
            this.ui.optionsContainer.className = 'options-container';
        }

        // Render Options
        q.options.forEach((optText, index) => {
            const btn = document.createElement('button');
            btn.className = 'option-btn';
            
            // Add a prefix for 4-choice (1., 2., 3., 4.)
            if (this.currentMode === 'fourChoice') {
                btn.innerHTML = `<strong>${index + 1}.</strong> ${optText}`;
            } else {
                btn.textContent = optText;
            }
            
            btn.onclick = () => this.selectOption(index, btn);
            this.ui.optionsContainer.appendChild(btn);
        });
    }

    selectOption(selectedIndex, buttonElement) {
        const q = this.currentQuestions[this.currentQuestionIndex];
        const isCorrect = selectedIndex === q.answer;
        
        // Disable all buttons
        const allButtons = this.ui.optionsContainer.querySelectorAll('.option-btn');
        allButtons.forEach(btn => btn.disabled = true);
        
        // Add classes
        if (isCorrect) {
            buttonElement.classList.add('correct');
            this.score++;
        } else {
            buttonElement.classList.add('wrong');
            allButtons[q.answer].classList.add('correct'); // Show correct answer
        }

        this.showFeedback(isCorrect, q.explanation);
    }

    showFeedback(isCorrect, explanation) {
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
        
        this.ui.explanationText.textContent = explanation;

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
            msgEl.textContent = 'パーフェクト！この調子で頑張りましょう！';
        } else if (percentage >= 0.7) {
            msgEl.textContent = '素晴らしい成績です！合格圏内ですね。';
        } else {
            msgEl.textContent = '復習をしっかりして、次は満点を目指しましょう！';
        }
    }

    goHome() {
        this.showScreen('home');
        window.scrollTo(0, 0);
    }
}

// Initialize App
const app = new TakkenApp();
