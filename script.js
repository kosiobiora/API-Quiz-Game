document.addEventListener('DOMContentLoaded', () => {
    const questionContainer = document.getElementById('question');
    const answersContainer = document.getElementById('answers');
    const resultContainer = document.getElementById('result');
    const progressBar = document.getElementById('progress-bar');
    const timerDisplay = document.getElementById('timer');
    const currentScoreDisplay = document.getElementById('currentScore');
    const highScoreDisplay = document.getElementById('highScore');
    const gameSetupDiv = document.getElementById('game-setup');
    const quizDiv = document.getElementById('quiz');
    const categorySelect = document.getElementById('category');
    const amountInput = document.getElementById('amount');
    const difficultySelect = document.getElementById('difficulty');
    const startButton = document.getElementById('start-btn');

    let currentQuestions = [];
    let score = 0;
    let questionIndex = 0;
    let highScore = parseInt(localStorage.getItem('HighScoreTrivia')) || 0;
    let timerInterval;
    const baseScorePerQuestion = 1000;
    const penaltyPerSecond = 10;
    const maxTimePerQuestion = 10;
    let questionStartTime;
    let userAnswers = [];

    highScoreDisplay.innerText = `High Score: ${highScore}`;

    function fetchCategories() {
        fetch('https://opentdb.com/api_category.php')
            .then(res => res.json())
            .then(data => {
                data.trivia_categories.forEach(cat => {
                    const option = document.createElement('option');
                    option.value = cat.id;
                    option.textContent = cat.name;
                    categorySelect.appendChild(option);
                });
            });
    }

    function startGame() {
        const category = categorySelect.value;
        const amount = amountInput.value;
        const difficulty = difficultySelect.value;
        fetchQuestions(amount, category, difficulty);
        gameSetupDiv.style.display = 'none';
        quizDiv.style.display = 'block';
        userAnswers = [];
    }

    function fetchQuestions(amount, category, difficulty) {
        let url = `https://opentdb.com/api.php?amount=${amount}`;
        if (category) url += `&category=${category}`;
        if (difficulty) url += `&difficulty=${difficulty}`;
        url += `&type=multiple`;

        fetch(url)
            .then(res => res.json())
            .then(data => {
                currentQuestions = data.results;
                questionIndex = 0;
                score = 0;
                displayQuestion();
            })
            .catch(err => alert('Error:' + err));
    }

    function startTimer() {
        let timeLeft = maxTimePerQuestion;
        timerDisplay.innerText = `Time: ${timeLeft}s`;
        timerInterval = setInterval(() => {
            timeLeft--;
            timerDisplay.innerText = `Time: ${timeLeft}s`;
            if (timeLeft <= 0) {
                clearInterval(timerInterval);
                handleTimeout();
            }
        }, 1000);
    }

    function stopTimer() {
        clearInterval(timerInterval);
    }

    function handleTimeout() {
        userAnswers.push({
            question: currentQuestions[questionIndex].question,
            correct: currentQuestions[questionIndex].correct_answer,
            user: "No Answer"
        });
        disableButtons();
        setTimeout(() => {
            questionIndex++;
            displayQuestion();
        }, 1000);
    }

    function displayQuestion() {
        if (questionIndex < currentQuestions.length) {
            const currentQuestion = currentQuestions[questionIndex];
            questionContainer.innerHTML = decodeHTML(currentQuestion.question);
            displayAnswers(currentQuestion);
            updateProgressBar();
            startTimer();
            questionStartTime = Date.now();
        } else {
            showResults();
        }
    }

    function displayAnswers(question) {
        stopTimer();
        answersContainer.innerHTML = '';
        const answers = [...question.incorrect_answers, question.correct_answer];
        shuffleArray(answers);
        answers.forEach(answer => {
            const button = document.createElement('button');
            button.innerHTML = decodeHTML(answer);
            button.className = 'answer-btn';
            button.addEventListener('click', () => selectAnswer(button, question.correct_answer));
            answersContainer.appendChild(button);
        });
    }

    function selectAnswer(selectedButton, correctAnswer) {
        stopTimer();
        const timeTaken = (Date.now() - questionStartTime) / 1000;
        const scoreForThisQuestion = Math.max(baseScorePerQuestion - Math.floor(timeTaken) * penaltyPerSecond, 0);
        disableButtons();
        const allButtons = [...answersContainer.children];
        const correctButton = allButtons.find(btn => decodeHTML(btn.innerHTML) === decodeHTML(correctAnswer));

        let userChoice = decodeHTML(selectedButton.innerHTML);
        userAnswers.push({
            question: currentQuestions[questionIndex].question,
            correct: correctAnswer,
            user: userChoice
        });

        if (userChoice === decodeHTML(correctAnswer)) {
            score += scoreForThisQuestion;
            selectedButton.classList.add('correct');
            resultContainer.innerText = `Correct! +${scoreForThisQuestion} Points`;
        } else {
            selectedButton.classList.add('incorrect');
            correctButton.classList.add('correct');
            resultContainer.innerText = `Wrong! Correct Answer: ${decodeHTML(correctAnswer)}`;
        }

        updateCurrentScore();

        setTimeout(() => {
            questionIndex++;
            displayQuestion();
            resultContainer.innerText = '';
        }, 1500);
    }

    function disableButtons() {
        const buttons = answersContainer.getElementsByClassName('answer-btn');
        for (let button of buttons) {
            button.disabled = true;
        }
    }

    function showResults() {
        stopTimer();
        questionContainer.innerText = 'Quiz Finished!';
        answersContainer.innerHTML = '';
        resultContainer.innerHTML = `Your final score: ${score} <br> Correct Answers: ${userAnswers.filter(a => a.user === a.correct).length}/${userAnswers.length}`;

        const reviewTitle = document.createElement('h3');
        reviewTitle.innerText = 'Question Review:';
        answersContainer.appendChild(reviewTitle);

        userAnswers.forEach(item => {
            const div = document.createElement('div');
            div.className = 'review-item';
            div.innerHTML = `<span>Q:</span> ${decodeHTML(item.question)}<br>
                             <span>Your Answer:</span> ${decodeHTML(item.user)}<br>
                             <span>Correct Answer:</span> ${decodeHTML(item.correct)}`;
            answersContainer.appendChild(div);
        });

        createConfetti();

        const restartButton = document.createElement('button');
        restartButton.textContent = 'Restart Quiz';
        restartButton.addEventListener('click', () => {
            quizDiv.style.display = 'none';
            gameSetupDiv.style.display = 'block';
            fetchCategories();
        });
        answersContainer.appendChild(restartButton);
    }

    function updateCurrentScore() {
        currentScoreDisplay.innerText = `Current Score: ${score}`;
    }

    function updateProgressBar() {
        const progress = ((questionIndex + 1) / currentQuestions.length) * 100;
        progressBar.style.width = `${progress}%`;
    }

    function shuffleArray(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
    }

    function decodeHTML(html) {
        const txt = document.createElement('textarea');
        txt.innerHTML = html;
        return txt.value;
    }

    function createConfetti() {
        for (let i = 0; i < 100; i++) {
            const confetti = document.createElement('div');
            confetti.className = 'confetti';
            confetti.style.left = Math.random() * window.innerWidth + 'px';
            confetti.style.backgroundColor = `hsl(${Math.random() * 360}, 100%, 50%)`;
            confetti.style.animationDuration = 2 + Math.random() * 3 + 's';
            document.body.appendChild(confetti);
            setTimeout(() => confetti.remove(), 5000);
        }
    }

    startButton.addEventListener('click', startGame);
    fetchCategories();
});
