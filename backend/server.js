require('dotenv').config(); // .env 파일의 환경 변수를 로드합니다.


// --- 1. 필수 모듈 불러오기 ---
const express = require('express');
const path = require('path');
const session = require('express-session'); // (추가!) 세션 관리 전문가
const passport = require('./config/passport'); // (추가!) 우리가 만든 passport 두뇌
const apiRoutes = require('./routes/apiRoutes');
const db = require('./config/db');


// --- 2. Express 앱 설정 ---
const app = express();
const PORT = 3000;


// --- 3. 미들웨어 설정 ---
app.use(express.json());
app.use('/css', express.static(path.join(__dirname, '../frontend/css')));
app.use('/js', express.static(path.join(__dirname, '../frontend/js')));

// (추가!) 세션 및 Passport 설정을 서버에 적용합니다.
// 이 코드는 라우팅 설정보다 반드시 위에 있어야 합니다.
app.use(session({
    secret: 'a_very_secret_key_for_tree_project', // 세션을 암호화하는 비밀 키입니다. 아무거나 길게 입력해도 됩니다.
    resave: false,
    saveUninitialized: false
}));
app.use(passport.initialize()); // passport 전문가를 초기화합니다.
app.use(passport.session());    // passport가 세션을 사용하도록 설정합니다.


// --- 4. 페이지 라우팅 ---
app.get('/', (req, res) => { res.sendFile(path.join(__dirname, '../frontend/views/index.html')); });
app.get('/teacher-login', (req, res) => { res.sendFile(path.join(__dirname, '../frontend/views/teacher_login.html')); });
app.get('/student-login', (req, res) => { res.sendFile(path.join(__dirname, '../frontend/views/student_login.html')); });
// ... (기타 페이지 라우팅은 그대로 유지) ...
app.get('/dashboard', (req, res) => { res.sendFile(path.join(__dirname, '../frontend/views/dashboard.html')); });
app.get('/bank', (req, res) => { res.sendFile(path.join(__dirname, '../frontend/views/bank.html')); });
app.get('/savings', (req, res) => { res.sendFile(path.join(__dirname, '../frontend/views/savings.html')); });
app.get('/transactions', (req, res) => { res.sendFile(path.join(__dirname, '../frontend/views/transactions.html')); });
app.get('/credit', (req, res) => { res.sendFile(path.join(__dirname, '../frontend/views/credit.html')); });
app.get('/health', (req, res) => { res.sendFile(path.join(__dirname, '../frontend/views/health.html')); });
app.get('/submission-logger', (req, res) => { res.sendFile(path.join(__dirname, '../frontend/views/jobs/submission_logger.html')); });
app.get('/teacher-dashboard', (req, res) => { res.sendFile(path.join(__dirname, '../frontend/views/teacher_dashboard.html')); });

// --- 5. API 라우팅 ---
app.use('/api', apiRoutes);


// --- 6. 서버 실행 및 DB 연결 테스트 ---
async function startServer() {
    try {
        const connection = await db.getConnection();
        console.log('✅ 데이터베이스 연결에 성공했습니다!');
        connection.release();

        app.listen(PORT, () => {
            console.log(`🌳 Tree-Project 서버가 http://localhost:${3000} 에서 실행 중입니다!`);
        });

    } catch (error) {
        console.error('❌ 데이터베이스 연결에 실패하여 서버를 시작할 수 없습니다:');
        console.error(error);
    }
}

startServer();