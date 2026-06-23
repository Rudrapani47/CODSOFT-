const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bodyParser = require('body-parser');
const jwt = require('jsonwebtoken');

const app = express();
const port = 5000;

const secret =
    '54350d0884c71816e86971b99155915ee1046faf19d3926478a640d6b35b0d1f326564653a93111c0c79695d882049c43b451fa539f58f60a5375dbc08bc07c7';

app.use(cors());
app.use(bodyParser.json());

// MongoDB Connection
mongoose
    .connect('mongodb://localhost:27017/project2')
    .then(() => console.log('MongoDB Connected'))
    .catch((err) => console.log('MongoDB Error:', err));

// User Schema
const userSchema = new mongoose.Schema({
    username: {
        type: String,
        unique: true,
    },
    password: String,
});

// Question Schema
const questionSchema = new mongoose.Schema({
    question: String,
    options: [String],
    answer: String,
    category: String,
});

// Progress Schema
const progressSchema = new mongoose.Schema({
    userId: mongoose.Schema.Types.ObjectId,
    category: String,
    correctAnswers: Number,
    wrongAnswers: Number,
});

// Models
const User = mongoose.model('User', userSchema);
const Question = mongoose.model('Question', questionSchema);
const Progress = mongoose.model('Progress', progressSchema);

// Add Question
app.post('/add-question', async(req, res) => {
    try {
        const { question, options, answer, category } = req.body;

        const newQuestion = new Question({
            question,
            options,
            answer,
            category,
        });

        await newQuestion.save();

        res.send('Question added!');
    } catch (error) {
        res.status(500).send(error.message);
    }
});

// Get Categories
app.get('/categories', async(req, res) => {
    try {
        const categories = await Question.distinct('category');
        res.json(categories);
    } catch (error) {
        res.status(500).send(error.message);
    }
});

// Get All Questions
app.get('/questions', async(req, res) => {
    try {
        const questions = await Question.find();
        res.json(questions);
    } catch (error) {
        res.status(500).send(error.message);
    }
});

// Get Questions by Category
app.get('/questions/:category', async(req, res) => {
    try {
        const { category } = req.params;

        const questions = await Question.find({
            category,
        });

        res.json(questions);
    } catch (error) {
        res.status(500).send(error.message);
    }
});

// Register
app.post('/register', async(req, res) => {
    try {
        const { username, password } = req.body;

        const user = new User({
            username,
            password,
        });

        await user.save();

        res.send('User registered!');
    } catch (error) {
        console.log(error);
        res.status(500).send('Registration failed');
    }
});

// Login
app.post('/login', async(req, res) => {
    try {
        const { username, password } = req.body;

        const user = await User.findOne({
            username,
        });

        if (!user || user.password !== password) {
            return res.status(401).send('Invalid credentials');
        }

        const token = jwt.sign({
                userId: user._id,
            },
            secret, {
                expiresIn: '1h',
            }
        );

        res.json({
            token,
        });
    } catch (error) {
        console.log(error);
        res.status(500).send('Login failed');
    }
});

// Auth Middleware
const authenticate = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
        return res.status(401).send('Unauthorized');
    }

    const token = authHeader.split(' ')[1];

    jwt.verify(token, secret, (err, decoded) => {
        if (err) {
            return res.status(401).send('Unauthorized');
        }

        req.userId = decoded.userId;

        next();
    });
};

// Save Progress
app.post('/save-progress', authenticate, async(req, res) => {
    try {
        const { category, correctAnswers, wrongAnswers } = req.body;

        const progress = new Progress({
            userId: req.userId,
            category,
            correctAnswers,
            wrongAnswers,
        });

        await progress.save();

        res.send('Progress saved!');
    } catch (error) {
        res.status(500).send(error.message);
    }
});

// Get Progress
app.get('/progress', authenticate, async(req, res) => {
    try {
        const progress = await Progress.find({
            userId: req.userId,
        });

        res.json(progress);
    } catch (error) {
        res.status(500).send(error.message);
    }
});

// Start Server
app.listen(port, () => {
    console.log(`Server running on http://localhost:${port}`);
});