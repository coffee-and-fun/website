const { packs, version } = document.querySelector('#main-content').dataset;

Vue.createApp({
  data() {
    return {
      isLoading: true,
      loadError: false,
      copyMessage: '',
      date: '',
      pausedAt: null,
      cards: [],
      currentCardIndex: 0,
      answers: [],
      startTime: null,
      endTime: null,
      quizFinished: false,
      bonusConfig: {
        fast: { time: 60, bonus: 5 },
        medium: { time: 120, bonus: 2 },
      },
    };
  },

  computed: {
    currentQuestion() {
      return this.cards[this.currentCardIndex] || null;
    },

    answered() {
      return this.answers[this.currentCardIndex] != null;
    },

    isCorrect() {
      return this.currentQuestion.options[this.answers[this.currentCardIndex]] === this.currentQuestion.answer;
    },

    correctCount() {
      return this.answers.filter((sel, i) => {
        const card = this.cards[i];
        if (!card || sel == null) return false;
        return card.options?.[sel] === card.answer;
      }).length;
    },

    totalTime() {
      if (!this.endTime || !this.startTime) return 0;
      return Math.round((this.endTime - this.startTime) / 1000);
    },

    bonus() {
      if (!this.quizFinished) return 0;
      if (this.totalTime <= this.bonusConfig.fast.time) return this.bonusConfig.fast.bonus;
      if (this.totalTime <= this.bonusConfig.medium.time) return this.bonusConfig.medium.bonus;
      return 0;
    },

    score() {
      const basePoints = this.correctCount * 10;
      const timePenalty = Math.round(this.totalTime);
      return Math.max(0, basePoints - timePenalty + this.bonus);
    },

    accuracy() {
      if (!this.cards.length) return '0%';
      return `${Math.round((this.correctCount / this.cards.length) * 100)}%`;
    },

    rank() {
      if (this.score >= 80) return "🏆 Legend";
      if (this.score >= 50) return "🔥 Hotshot";
      if (this.score >= 20) return "👍 Good";
      return "Keep practicing";
    },

    today() {
      return new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" });
    },

    shareText() {
      return [
        `✏️ 10 Daily Trivia - ${this.today}`,
        `Accuracy: ${this.accuracy}`,
        `Correct: ${this.correctCount}/${this.cards.length}`,
        `Score: ${this.score}`,
        this.rank,
      ].join("\n");
    },
  },

  mounted() {
    this.initQuiz();
  },

  methods: {
    optionClass(idx) {
      if (!this.answered) return '';
      if (this.currentQuestion.options[idx] === this.currentQuestion.answer) return 'quiz-correct';
      if (idx === this.answers[this.currentCardIndex]) return 'quiz-wrong';
      return '';
    },

    async copyShareText() {
      try {
        await navigator.clipboard.writeText(this.shareText);
        this.copyMessage = 'Score copied.';
      } catch {
        this.copyMessage = 'Copy this score manually: ' + this.shareText;
      }
    },

    async initQuiz() {
      this.isLoading = true;
      this.loadError = false;
      const now = new Date();
      this.date = now.toLocaleDateString('en-CA');
      try {
        this.restoreState();
        if (!this.cards.length) {
          // Use local midnight for both the daily selection and the saved game.
          const day = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000;
          const response = await fetch(`/assets/trivia/${day % packs}.json?v=${version}`);
          if (!response.ok) throw new Error('Missing quiz pack');
          const bank = await response.json();
          if (!Array.isArray(bank) || bank.length < 10) throw new Error('Incomplete quiz pack');
          const start = Math.floor(day / packs) * 10;
          this.cards = Array.from({ length: 10 }, (_, i) => {
            const card = bank[(start + i) % bank.length];
            return { ...card, options: this.shuffle(card.options) };
          });
          this.startTime = Date.now();
          this.saveState();
        }
      } catch {
        this.loadError = true;
      } finally {
        this.isLoading = false;
      }
    },

    shuffle(arr) {
      const a = Array.isArray(arr) ? arr.slice() : [];
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    },

    restoreState() {
      try {
        const st = JSON.parse(localStorage.getItem('quizState'));
        if (st?.date !== this.date || localStorage.getItem('dailyDate') !== this.date) return;
        const cards = JSON.parse(localStorage.getItem('dailyQuestions'));
        if (cards?.length !== 10 || !Array.isArray(st.answers) || !cards[st.currentCardIndex]) return;
        this.cards = cards;
        this.currentCardIndex = st.currentCardIndex;
        this.answers = st.answers;
        this.startTime = st.startTime;
        this.endTime = st.endTime;
        this.pausedAt = st.pausedAt;
        this.quizFinished = st.finished;
      } catch { /* The game also works when browser storage is unavailable. */ }
    },

    saveState() {
      try {
        localStorage.setItem('dailyDate', this.date);
        localStorage.setItem('dailyQuestions', JSON.stringify(this.cards));
        localStorage.setItem('quizState', JSON.stringify({
          date: this.date,
          currentCardIndex: this.currentCardIndex,
          answers: this.answers,
          startTime: this.startTime,
          pausedAt: this.pausedAt,
          endTime: this.endTime,
          finished: this.quizFinished,
        }));
      } catch { /* Keep the current round in memory. */ }
    },

    selectOption(idx) {
      if (this.quizFinished || this.answered) return;
      this.answers[this.currentCardIndex] = idx;
      this.pausedAt = Date.now();
      this.saveState();
      this.$nextTick(() => this.$refs.feedback.focus());
    },

    navigate(step) {
      // Keep the original speed score, excluding time spent reading answer feedback.
      const now = Date.now();
      if (this.pausedAt) this.startTime += now - this.pausedAt;
      if (this.currentCardIndex + step === this.cards.length) {
        this.endTime = now;
        this.quizFinished = true;
      } else {
        this.currentCardIndex += step;
      }
      this.pausedAt = this.answered ? now : null;
      this.saveState();
      this.$nextTick(() => (this.$refs.summary || this.$refs.question).focus());
    },

    nextQuestion() {
      if (this.answered && !this.quizFinished) this.navigate(1);
    },

    prevQuestion() {
      if (this.currentCardIndex > 0) this.navigate(-1);
    },
  },
}).mount('#main-content');
