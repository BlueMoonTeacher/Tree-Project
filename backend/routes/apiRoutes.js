// --- 1. 필수 모듈 및 컨트롤러 불러오기 ---
const express = require('express');
const router = express.Router();

// 컨트롤러 (각각의 전문 요리사)
const authController = require('../controllers/authController');
const studentController = require('../controllers/studentController');
const teacherController = require('../controllers/teacherController');

// Passport (인증 전문가)
const passport = require('../config/passport');


// ====================================================================
// 학생 관련 API (기존 기능)
// ====================================================================

// --- 학생 인증 API ---
router.post('/check-student', authController.checkStudent);
router.post('/login', authController.login);

// --- 학생 페이지 데이터 API ---
router.post('/dashboard-info', studentController.getDashboardInfo);
router.post('/bank-info', studentController.getBankInfo);
router.post('/savings-page-info', studentController.getSavingsPageInfo);
router.post('/apply-for-saving', studentController.applyForSaving);
router.post('/transaction-info', studentController.getTransactionInfo);
router.post('/credit-info', studentController.getCreditInfo);
router.post('/health-info', studentController.getHealthInfo);
router.post('/submission-logger-data', studentController.getSubmissionLoggerData);
router.post('/record-submission', studentController.recordSubmission);
router.put('/update-submission', studentController.updateSubmission);


// ====================================================================
// 선생님 관련 API (새로운 기능)
// ====================================================================

// --- 선생님 인증 (Google OAuth) API ---

// '/api/auth/google' 경로로 GET 요청이 오면, Passport를 통해 Google 로그인 페이지로 리디렉션합니다.
router.get('/auth/google',
    passport.authenticate('google', { scope: ['profile', 'email'] })
);

// Google에서 로그인이 성공적으로 완료되면, '/api/auth/google/callback' 경로로 리디렉션됩니다.
router.get('/auth/google/callback',
    // Passport가 Google로부터 받은 정보를 검증합니다. 실패 시 '/teacher-login'으로 돌려보냅니다.
    passport.authenticate('google', { failureRedirect: '/teacher-login' }),
    // 성공 시, 다음 함수가 실행됩니다.
    (req, res) => {
        console.log('✅ Google 로그인 및 DB 처리 성공! 사용자:', req.user);
        // 로그인에 성공했으므로, 선생님 대시보드 페이지로 이동시킵니다.
        res.redirect('/teacher-dashboard');
    }
);

// 현재 로그인 상태를 확인하는 API (프론트엔드에서 유용하게 사용됩니다)
router.get('/auth/check', (req, res) => {
    // req.isAuthenticated()는 Passport가 제공하는, 로그인 여부를 boolean 값으로 알려주는 함수입니다.
    if (req.isAuthenticated()) {
        res.json({ success: true, user: req.user });
    } else {
        res.json({ success: false });
    }
});

// 로그아웃 API
router.get('/auth/logout', (req, res, next) => {
    // req.logout()은 Passport가 세션에서 사용자 정보를 삭제하는 함수입니다.
    req.logout((err) => {
        if (err) { return next(err); }
        // 로그아웃 성공 시, 메인 페이지로 이동합니다.
        res.redirect('/');
    });
});


// --- 선생님 페이지 데이터 API ---

// 선생님 대시보드에 필요한 데이터(선생님 정보, 학급 목록)를 요청하는 API
router.get('/teacher/dashboard-data', teacherController.getDashboardData);

// 새로운 학급을 생성하는 API
router.post('/teacher/classrooms', teacherController.createClassroom);

// (추가!) 특정 학급의 학생 목록을 조회하는 API
router.get('/teacher/classrooms/:classroomId/students', teacherController.getStudentsByClassroom);

// (추가!) 새로운 학생을 학급에 추가하는 API
router.post('/teacher/students', studentController.createStudent);


// --- 2. 라우터 내보내기 ---
module.exports = router;