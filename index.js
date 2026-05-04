```javascript
// Sentiment Analysis Bot - Análisis de sentimientos en tiempo real
const readline = require('readline');
const fs = require('fs');
const path = require('path');

// Base de datos de palabras con sentimiento
const sentimentDatabase = {
  positive: [
    'excelente', 'maravilloso', 'fantástico', 'increíble', 'perfecto',
    'hermoso', 'amor', 'feliz', 'alegre', 'genial', 'brilliant', 'awesome',
    'good', 'great', 'wonderful', 'amazing', 'excellent', 'fantastic',
    'super', 'bueno', 'bonito', 'lindo', 'espléndido', 'radiante'
  ],
  negative: [
    'terrible', 'horrible', 'malo', 'peor', 'odio', 'triste', 'deprimido',
    'enojado', 'furioso', 'disgusted', 'awful', 'terrible', 'hate', 'bad',
    'worst', 'ugly', 'nasty', 'disgusting', 'awful', 'pésimo', 'detestable'
  ],
  neutral: [
    'okay', 'normal', 'regular', 'medio', 'así así', 'nada especial'
  ]
};

// Palabras modificadoras de intensidad
const intensifiers = {
  very: 1.5,
  extremely: 1.8,
  absolutely: 2.0,
  really: 1.5,
  so: 1.5,
  too: 1.3,
  muy: 1.5,
  extremadamente: 1.8,
  absolutamente: 2.0,
  realmente: 1.5,
  demasiado: 1.3
};

const negators = ['no', 'not', 'never', 'neither', 'nor', 'no', 'nunca', 'jamás', 'ni'];

class SentimentAnalyzer {
  constructor() {
    this.analysisHistory = [];
  }

  // Limpia y prepara el texto
  preprocessText(text) {
    return text.toLowerCase()
      .replace(/[!?.,;:]/g, '')
      .split(/\s+/)
      .filter(word => word.length > 0);
  }

  // Detecta emojis y emoticonos
  detectEmojis(text) {
    const emojiPositive = ['😊', '😄', '😍', '🎉', '❤️', '👍', '😃', '🥰'];
    const emojiNegative = ['😢', '😭', '😠', '😡', '👎', '😤', '😔', '🤮'];
    
    let emojiScore = 0;
    let emojiCount = 0;

    emojiPositive.forEach(emoji => {
      if (text.includes(emoji)) {
        emojiScore += 1;
        emojiCount++;
      }
    });

    emojiNegative.forEach(emoji => {
      if (text.includes(emoji)) {
        emojiScore -= 1;
        emojiCount++;
      }
    });

    return { score: emojiScore, count: emojiCount };
  }

  // Analiza el sentimiento del texto
  analyzeSentiment(text) {
    const words = this.preprocessText(text);
    const emojiAnalysis = this.detectEmojis(text);
    
    let score = 0;
    let positiveWords = [];
    let negativeWords = [];
    let foundWords = [];

    for (let i = 0; i < words.length; i++) {
      const word = words[i];
      let wordScore = 0;

      // Detecta palabras positivas
      if (sentimentDatabase.positive.includes(word)) {
        wordScore = 1;
        positiveWords.push(word);
        foundWords.push({ word, type: 'positive' });
      }
      // Detecta palabras negativas
      else if (sentimentDatabase.negative.includes(word)) {
        wordScore = -1;
        negativeWords.push(word);
        foundWords.push({ word, type: 'negative' });
      }

      // Aplica intensificadores
      if (wordScore !== 0 && i > 0) {
        const previousWord = words[i - 1];
        if (intensifiers[previousWord]) {
          wordScore *= intensifiers[previousWord];
        }
      }

      // Invierte score si hay negación
      if (wordScore !== 0 && i > 0) {
        const previousWord = words[i - 1];
        if (negators.includes(previousWord)) {
          wordScore *= -0.5;
        }
      }

      score += wordScore;
    }

    // Añade puntuación de emojis
    score += emojiAnalysis.score;

    // Calcula sentimiento final
    const sentimentScore = score / Math.max(1, foundWords.length || 1);
    const result = this.classifySentiment(sentimentScore, foundWords.length > 0);

    const analysis = {
      text,
      score: sentimentScore.toFixed(2),
      sentiment: result.sentiment,
      confidence: result.confidence,
      positiveWords,
      negativeWords,
      emojisDetected: emojiAnalysis.count,
      timestamp: new Date().toISOString()
    };

    this.analysisHistory.push(analysis);
    return analysis;
  }

  // Clasifica el sentimiento basado en el score
  classifySentiment(score, hasWords) {
    let sentiment, confidence;

    if (!hasWords && score === 0) {
      sentiment = 'NEUTRAL';
      confidence = 0.5;
    } else if (score > 0