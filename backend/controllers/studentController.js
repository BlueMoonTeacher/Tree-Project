// (추가!) 데이터베이스 연결 모듈 불러오기
const db = require('../config/db');

// 임시 데이터베이스 (모든 학생의 상세 정보를 담고 있는 가상 DB)
const mockStudentDetails = {
    '손예지': {
        name: '손예지',
        role: '일반학생',
        balance: 15000,
        creditRating: '1등급',
        totalNetIncome: 50000,
        paydayCount: 2,
        totalSpending: 15000,
        totalPrincipalSaved: 20000,
        totalInterestEarned: 500,
        savingsList: [
            { productName: '14일 예금', amount: '10,000', purchaseDate: '2025.08.01', maturityDate: '2025.08.15', rate: '2.5', status: '만기됨(찾기대기)', canWithdraw: true, sheetRowIndex: 5 },
            { productName: '28일 예금', amount: '10,000', purchaseDate: '2025.08.10', maturityDate: '2025.09.07', rate: '3.0', status: '예금중', canWithdraw: false, sheetRowIndex: 8 }
        ],
        transactions: [
            { date: '08/01', dateValue: new Date('2025-08-01'), type: '월급', description: '7월 정기 급여', amount: 25000 },
            { date: '08/02', dateValue: new Date('2025-08-02'), type: '마트구매', description: '간식 구매', amount: -5000 },
            { date: '08/10', dateValue: new Date('2025-08-10'), type: '은행', description: '28일 예금 가입', amount: -10000 },
            { date: '08/15', dateValue: new Date('2025-08-15'), type: '벌금', description: '지각 벌금', amount: -1000 },
            { date: '09/01', dateValue: new Date('2025-09-01'), type: '월급', description: '8월 정기 급여', amount: 25000 },
            { date: '09/05', dateValue: new Date('2025-09-05'), type: '마트구매', description: '학용품 구매', amount: -4000 },
        ],
        creditLogs: [
            { timestamp: new Date('2025-08-01'), standardDate: new Date('2025-08-01'), standardDateStr: '2025-08-01', submissionType: '일기', result: '제출', scoreChange: 5 },
            { timestamp: new Date('2025-08-05'), standardDate: new Date('2025-08-05'), standardDateStr: '2025-08-05', submissionType: '숙제', result: '미제출', scoreChange: -10 },
            { timestamp: new Date('2025-08-10'), standardDate: new Date('2025-08-10'), standardDateStr: '2025-08-10', submissionType: '일기', result: '제출', scoreChange: 5 },
            { timestamp: new Date('2025-09-02'), standardDate: new Date('2025-09-02'), standardDateStr: '2025-09-02', submissionType: '독서록', result: '우수', scoreChange: 10 },
            { timestamp: new Date('2025-09-03'), standardDate: new Date('2025-09-03'), standardDateStr: '2025-09-03', submissionType: '숙제', result: '제출', scoreChange: 5 },
        ],
        initialCreditScore: 50
    },
    '홍길동': {
        name: '홍길동',
        role: '국세청장',
        balance: 25000,
        creditRating: '2등급',
        // (홍길동 학생의 상세 데이터는 생략)
    },
};

// 대시보드 정보 제공 함수
exports.getDashboardInfo = (req, res) => {
    const { studentName } = req.body;
    const studentData = mockStudentDetails[studentName];

    if (studentData) {
        const now = new Date();
        const formattedDate = `${now.getFullYear()}년 ${now.getMonth() + 1}월 ${now.getDate()}일`;
        
        const responseData = {
            success: true,
            studentName: studentData.name,
            role: studentData.role,
            todayDate: formattedDate,
            currentBalanceFormatted: studentData.balance.toLocaleString() + " 햇살",
            creditScore: studentData.creditRating
        };
        res.json(responseData);
    } else {
        res.status(404).json({ success: false, message: '학생 정보를 찾을 수 없습니다.' });
    }
};

// 은행 페이지 정보 제공 함수
exports.getBankInfo = (req, res) => {
    const { studentName } = req.body;
    console.log(`서버: '${studentName}' 학생의 은행 정보를 요청받았습니다.`);
    const studentData = mockStudentDetails[studentName];

    if (studentData) {
        res.json({ success: true, ...studentData });
    } else {
        res.status(404).json({ success: false, message: '학생 은행 정보를 찾을 수 없습니다.' });
    }
};

// 소비내역 페이지 정보 제공 함수
exports.getTransactionInfo = (req, res) => {
    const { studentName, month } = req.body;
    console.log(`서버: '${studentName}' 학생의 '${month || '전체'}' 소비내역을 요청받았습니다.`);
    const studentData = mockStudentDetails[studentName];

    if (studentData) {
        let totalSavings = 0;
        let totalMartSpending = 0;
        let totalFines = 0;
        const allTransactions = studentData.transactions || [];
        
        allTransactions.forEach(tx => {
            if (tx.amount < 0) {
                if (tx.type === '은행') totalSavings += Math.abs(tx.amount);
                else if (tx.type === '마트구매') totalMartSpending += Math.abs(tx.amount);
                else if (tx.type === '벌금') totalFines += Math.abs(tx.amount);
            }
        });

        let balance = 0;
        const transactionListWithBalance = allTransactions
            .map(tx => {
                balance += tx.amount;
                return { ...tx, balanceAfterTx: balance };
            })
            .filter(tx => {
                if (!month) return true;
                const txMonth = `${tx.dateValue.getFullYear()}-${String(tx.dateValue.getMonth() + 1).padStart(2, '0')}`;
                return txMonth === month;
            })
            .sort((a, b) => b.dateValue - a.dateValue);

        const availableMonths = [...new Set(allTransactions.map(tx => `${tx.dateValue.getFullYear()}-${String(tx.dateValue.getMonth() + 1).padStart(2, '0')}`))]
            .sort().reverse();
        
        const responseData = {
            success: true,
            totalNetIncome: studentData.totalNetIncome,
            paydayCount: studentData.paydayCount,
            totalSavings,
            totalMartSpending,
            totalFines,
            transactionList: transactionListWithBalance,
            availableMonths,
        };
        res.json(responseData);
    } else {
        res.status(404).json({ success: false, message: '학생 소비내역 정보를 찾을 수 없습니다.' });
    }
};

// 신용등급 페이지 정보를 제공하는 함수
exports.getCreditInfo = (req, res) => {
    const { studentName, month } = req.body;
    console.log(`서버: '${studentName}' 학생의 '${month || '전체'}' 신용기록을 요청받았습니다.`);
    const studentData = mockStudentDetails[studentName];

    if (studentData) {
        const allLogs = (studentData.creditLogs || []).sort((a,b) => a.standardDate - b.standardDate);
        const initialScore = studentData.initialCreditScore || 50;

        let cumulativeScore = initialScore;
        const logsWithCumulative = allLogs.map(log => {
            cumulativeScore += log.scoreChange;
            if (cumulativeScore > 100) cumulativeScore = 100;
            if (cumulativeScore < 0) cumulativeScore = 0;
            return { ...log, cumulativeScore };
        });

        const filteredLogs = month
            ? logsWithCumulative.filter(log => log.standardDateStr.startsWith(month))
            : logsWithCumulative;
        
        const availableMonths = [...new Set(allLogs.map(log => log.standardDateStr.substring(0, 7)))].sort().reverse();

        const monthlyScoresLog = {};
        let scoreForChart = initialScore;
        allLogs.forEach(log => {
            scoreForChart += log.scoreChange;
            if (scoreForChart > 100) scoreForChart = 100;
            if (scoreForChart < 0) scoreForChart = 0;
            const logMonth = log.standardDateStr.substring(0, 7);
            if (!monthlyScoresLog[logMonth]) monthlyScoresLog[logMonth] = [];
            monthlyScoresLog[logMonth].push(scoreForChart);
        });

        const monthlyMaxScores = {};
        for (const m in monthlyScoresLog) {
            monthlyMaxScores[m] = Math.max(...monthlyScoresLog[m]);
        }
        
        const responseData = {
            success: true,
            creditLogs: filteredLogs.sort((a,b) => b.standardDate - a.standardDate),
            availableMonths,
            monthlyMaxScoresData: monthlyMaxScores,
        };
        res.json(responseData);
    } else {
        res.status(404).json({ success: false, message: '학생 신용기록 정보를 찾을 수 없습니다.' });
    }
};


// (추가!) 나의 건강 페이지 정보를 제공하는 새로운 함수
exports.getHealthInfo = (req, res) => {
    const { studentName } = req.body;
    console.log(`서버: '${studentName}' 학생의 건강 정보를 요청받았습니다.`);
    const studentData = mockStudentDetails[studentName];

    if (studentData) {
        // --- GAS 함수들의 로직을 '번역'하여 임시 데이터 생성 ---

        // 1. getMealData 로직 번역 (임시 데이터)
        const todayMenu = "잡곡밥<br>소고기 미역국<br>돼지갈비찜<br>배추김치<br>사과";

        // 2. getWeeklyMealScores 로직 번역 (임시 데이터)
        // 월, 화, 수, 목, 금 순서
        const weeklyScores = [100, 75, 50, 100, null];

        // 3. getMealStats 로직 번역 (임시 데이터)
        const averageScore = 81.3;

        // ---------------------------------------------
        
        const responseData = {
            success: true,
            todayMenu: todayMenu,
            weeklyScores: weeklyScores,
            averageScore: averageScore
        };
        res.json(responseData);

    } else {
        res.status(404).json({ success: false, message: '학생 건강 정보를 찾을 수 없습니다.' });
    }
};

// (추가!) 신용점수 규칙 임시 데이터베이스 (GAS의 getCreditScoreRules 역할)
const mockCreditScoreRules = [
    { type: '일기', category: '제출', scoreChange: 5 },
    { type: '일기', category: '우수', scoreChange: 10 },
    { type: '일기', category: '미제출', scoreChange: -5 },
    { type: '숙제', category: '제출', scoreChange: 5 },
    { type: '숙제', category: '미제출', scoreChange: -10 },
    { type: '독서록', category: '제출', scoreChange: 7 },
    { type: '독서록', category: '우수', scoreChange: 15 },
    { type: '독서록', category: '미제출', scoreChange: -7 },
];

// (추가!) 전체 학생 목록 임시 데이터베이스 (GAS의 getAllStudents 역할)
const mockAllStudents = [
    { id: '5106', name: '손예지' },
    { id: '1001', name: '홍길동' },
    { id: '2002', name: '김철수' },
    { id: '3003', name: '박영희' },
    { id: '4004', name: '이순신' },
];

exports.getSubmissionLoggerData = (req, res) => {
    const { studentName } = req.body; // 접속한 통계청장 이름
    console.log(`서버: '${studentName}' 통계청장이 제출 기록 페이지 데이터 요청.`);

    const loggerData = mockStudentDetails[studentName];

    // 역할 확인 (실제 시스템에서는 더 엄격한 인증 필요)
    if (!loggerData || loggerData.role !== '국세청장') { // '통계청장' 역할을 '국세청장'으로 가정
        return res.status(403).json({ success: false, message: '접근 권한이 없습니다.' });
    }

    // GAS 로직 번역: 제출물 종류와 결과 목록 생성
    const submissionTypes = [...new Set(mockCreditScoreRules.map(rule => rule.type))].sort();
    const submissionResults = [...new Set(mockCreditScoreRules.map(rule => rule.category))].sort();

    const responseData = {
        success: true,
        loggerName: studentName,
        students: mockAllStudents.filter(s => s.name !== studentName), // 자기 자신은 제외
        submissionTypes: submissionTypes,
        submissionResults: submissionResults,
    };
    res.json(responseData);
};


/**
 * [API] 새로운 제출 기록을 저장하는 함수
 * (GAS의 recordSubmission 역할)
 */
exports.recordSubmission = (req, res) => {
    const { studentId, studentName, submissionType, submissionResult, submissionStandardDate, remarks, loggerName } = req.body;
    console.log(`서버: 새로운 제출 기록 저장 요청 받음`, req.body);
    
    // 1. 입력값 유효성 검사
    if (!studentId || !submissionType || !submissionResult || !submissionStandardDate) {
        return res.status(400).json({ success: false, message: '필수 정보가 누락되었습니다.' });
    }
    
    const targetStudent = mockStudentDetails[studentName];
    if (!targetStudent) {
        return res.status(404).json({ success: false, message: '해당 학생을 찾을 수 없습니다.' });
    }

    // 2. 중복 기록 확인 (GAS의 isDuplicate 로직)
    const isDuplicate = (targetStudent.creditLogs || []).some(log => 
        log.standardDateStr === submissionStandardDate && log.submissionType === submissionType
    );

    if (isDuplicate) {
        return res.json({ success: false, message: `[${submissionType}] 항목은 해당 날짜에 이미 기록이 존재합니다.`, existingRecord: true });
    }

    // 3. 점수 계산 (GAS의 scoreRules.find 로직)
    const rule = mockCreditScoreRules.find(r => r.type === submissionType && r.category === submissionResult);
    const scoreChange = rule ? rule.scoreChange : 0;

    // 4. 새 기록 객체 생성 및 데이터베이스(mock)에 추가
    const newLog = {
        timestamp: new Date(),
        standardDate: new Date(submissionStandardDate),
        standardDateStr: submissionStandardDate,
        submissionType: submissionType,
        result: submissionResult,
        scoreChange: scoreChange,
        remarks: remarks || "",
        logger: loggerName, // 기록자 정보 추가
    };

    if (!targetStudent.creditLogs) {
        targetStudent.creditLogs = [];
    }
    targetStudent.creditLogs.push(newLog);

    console.log(`성공: ${studentName} 학생의 ${submissionType} 기록 추가 완료.`);
    res.json({ success: true, message: `${studentName} 학생의 제출물 기록이 완료되었습니다.` });
};


/**
 * [API] 기존 제출 기록을 수정하는 함수
 * (GAS의 updateSubmission 역할)
 */
exports.updateSubmission = (req, res) => {
    const { studentId, studentName, submissionType, newResult, submissionStandardDate, newRemarks, loggerName } = req.body;
    console.log(`서버: 제출 기록 수정 요청 받음`, req.body);
    
    const targetStudent = mockStudentDetails[studentName];
    if (!targetStudent || !targetStudent.creditLogs) {
        return res.status(404).json({ success: false, message: '해당 학생의 기록을 찾을 수 없습니다.' });
    }

    // 1. 수정할 로그 찾기 (GAS의 for loop 로직)
    const logIndex = targetStudent.creditLogs.findIndex(log => 
        log.standardDateStr === submissionStandardDate && log.submissionType === submissionType
    );

    if (logIndex === -1) {
        return res.status(404).json({ success: false, message: '수정할 원본 기록을 찾지 못했습니다.'});
    }

    // 2. 새 점수 계산
    const rule = mockCreditScoreRules.find(r => r.type === submissionType && r.category === newResult);
    const newScoreChange = rule ? rule.scoreChange : 0;

    // 3. 데이터베이스(mock)의 기록 업데이트
    const originalLog = targetStudent.creditLogs[logIndex];
    originalLog.result = newResult;
    originalLog.scoreChange = newScoreChange;
    originalLog.remarks = newRemarks || "";
    originalLog.logger = loggerName;
    originalLog.timestamp = new Date(); // 수정 시각 업데이트

    console.log(`성공: ${studentName} 학생의 ${submissionType} 기록 수정 완료.`);
    res.json({ success: true, message: `${studentName} 학생의 제출물 기록을 성공적으로 수정했습니다.` });
};

// (추가!) 저축 상품 정보 임시 데이터베이스 (GAS의 getSavingsProductsInfo 역할)
const mockSavingsProducts = {
    "14일 예금": {
        durationDays: 14,
        ratesByCredit: [
            { rating: "1등급", rate: 2.5 },
            { rating: "2등급", rate: 2.0 },
            { rating: "3등급", rate: 1.8 },
        ]
    },
    "28일 예금": {
        durationDays: 28,
        ratesByCredit: [
            { rating: "1등급", rate: 3.5 },
            { rating: "2등급", rate: 3.0 },
            { rating: "3등급", rate: 2.8 },
        ]
    }
};

// --- 은행 저축 기능 컨트롤러 ---

/**
 * [API] 저축 신청 페이지에 필요한 초기 데이터를 제공하는 함수
 * (GAS의 getSavingsApplyHtml 역할)
 */
exports.getSavingsPageInfo = (req, res) => {
    const { studentName } = req.body;
    console.log(`서버: '${studentName}' 학생의 저축 신청 페이지 데이터 요청.`);
    
    const studentData = mockStudentDetails[studentName];
    if (!studentData) {
        return res.status(404).json({ success: false, message: '학생 정보를 찾을 수 없습니다.' });
    }

    // 학생 정보와 저축 상품 정보를 합쳐서 전송
    const responseData = {
        success: true,
        studentName: studentData.name,
        currentBalance: studentData.balance,
        creditRating: studentData.creditRating,
        savingsProducts: mockSavingsProducts,
    };
    res.json(responseData);
};


/**
 * [API] 학생의 저축(예금) 신청을 처리하는 함수
 * (GAS의 applyForSavings 역할)
 */
exports.applyForSaving = (req, res) => {
    const { studentName, productName, depositAmount } = req.body;
    const amount = Number(depositAmount);
    console.log(`서버: '${studentName}' 학생, '${productName}' ${amount}햇살 가입 신청.`);

    // 1. 입력값 유효성 검사 (GAS 로직 번역)
    if (!studentName || !productName || !amount) {
        return res.status(400).json({ success: false, message: "필수 정보가 누락되었습니다." });
    }
    if (amount <= 0) {
        return res.json({ success: false, message: "예금액은 0보다 커야 합니다." });
    }
    if (amount % 100 !== 0) {
        return res.json({ success: false, message: "예금액은 100 햇살 단위로만 가능합니다." });
    }

    // 2. 학생 정보 및 잔액 확인
    const studentData = mockStudentDetails[studentName];
    if (!studentData) {
        return res.status(404).json({ success: false, message: '학생 정보를 찾을 수 없습니다.' });
    }
    if (studentData.balance < amount) {
        return res.json({ success: false, message: `잔액이 부족합니다. (현재 잔액: ${studentData.balance.toLocaleString()} 햇살)` });
    }
    
    // 3. 상품 정보 및 이율 확인 (GAS 로직 번역)
    const productInfo = mockSavingsProducts[productName];
    if (!productInfo) {
        return res.status(404).json({ success: false, message: "선택한 상품 정보를 찾을 수 없습니다." });
    }
    const rateInfo = productInfo.ratesByCredit.find(r => r.rating === studentData.creditRating);
    if (!rateInfo) {
        return res.status(404).json({ success: false, message: `현재 신용등급(${studentData.creditRating})에 맞는 이율을 찾을 수 없습니다.` });
    }

    // 4. 데이터베이스(mock) 업데이트
    try {
        // 4-1. 학생 잔액 차감
        studentData.balance -= amount;
        
        // 4-2. 거래내역(transactions)에 기록 추가
        const newTransaction = {
            date: new Date().toLocaleDateString('ko-KR', { month: '2-digit', day: '2-digit' }).replace(/\.\s*/g, '/').replace(/\/$/, ''),
            dateValue: new Date(),
            type: '은행',
            description: `${productName} 가입`,
            amount: -amount
        };
        studentData.transactions.push(newTransaction);
        
        // 4-3. 예금 목록(savingsList)에 새 예금 추가 (GAS 로직 번역)
        const purchaseDate = new Date();
        const maturityDate = new Date(purchaseDate.getTime() + productInfo.durationDays * 24 * 60 * 60 * 1000);
        
        const newSaving = {
            productName: productName,
            amount: amount.toLocaleString(),
            purchaseDate: purchaseDate.toLocaleDateString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit' }).replace(/\.\s*/g, '.').replace(/\.$/, ''),
            maturityDate: maturityDate.toLocaleDateString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit' }).replace(/\.\s*/g, '.').replace(/\.$/, ''),
            rate: rateInfo.rate.toString(),
            status: '예금중', // Express 버전에서는 '승인대기' 없이 바로 '예금중'으로 처리
            canWithdraw: false,
            // sheetRowIndex는 더 이상 필요 없음
        };
        studentData.savingsList.push(newSaving);

        console.log(`성공: ${studentName} 학생의 예금 가입 처리 완료. 남은 잔액: ${studentData.balance}`);
        res.json({ success: true, message: `${productName} (${amount.toLocaleString()} 햇살) 가입이 완료되었습니다!` });

    } catch (error) {
        console.error("저축 신청 처리 중 서버 오류:", error);
        res.status(500).json({ success: false, message: '처리 중 서버에 오류가 발생했습니다.' });
    }
};


// ====================================================================
// (추가!) 선생님 관련 기능 - DB 연동
// ====================================================================

/**
 * [API] POST /api/teacher/students
 * 선생님이 새로운 학생을 자신의 학급에 추가합니다.
 */
exports.createStudent = async (req, res) => {
    // 1. Passport를 통해 로그인한 선생님인지 먼저 확인합니다.
    if (!req.isAuthenticated() || !req.user) {
        return res.status(401).json({ success: false, message: '학생을 추가하려면 로그인이 필요합니다.' });
    }

    try {
        // 2. 프론트엔드에서 보낸 학생 정보(학급 ID, 이름, 번호)를 추출합니다.
        const { classroomId, studentName, studentNumber } = req.body;
        const teacherId = req.user.id;

        // 3. 필수 정보가 모두 있는지 확인합니다.
        if (!classroomId || !studentName || !studentNumber) {
            return res.status(400).json({ success: false, message: '학급 ID, 학생 이름, 번호는 필수 입력 항목입니다.' });
        }

        // 4. (보안 강화) 학생을 추가하려는 학급이 현재 로그인한 선생님의 학급이 맞는지 확인합니다.
        const [classroom] = await db.query(
            'SELECT * FROM Classrooms WHERE id = ? AND teacherId = ?',
            [classroomId, teacherId]
        );

        // 만약 조회 결과가 없다면, 권한이 없는 것입니다.
        if (!classroom || classroom.length === 0) {
            return res.status(403).json({ success: false, message: '자신의 학급에만 학생을 추가할 수 있습니다.' });
        }

        // 5. 모든 확인이 끝났으면, 데이터베이스 'Students' 테이블에 새로운 학생을 삽입(INSERT)합니다.
        // 초기 비밀번호는 '학번'과 동일하게 설정합니다.
        const [result] = await db.query(
            'INSERT INTO Students (classroomId, studentName, studentNumber, studentPassword) VALUES (?, ?, ?, ?)',
            [classroomId, studentName, studentNumber, studentNumber.toString()] // studentPassword는 문자열이어야 함
        );

        // 6. 성공적으로 삽입되면, 새로 생성된 학생의 정보를 포함하여 성공 응답을 보냅니다.
        res.status(201).json({
            success: true,
            message: `'${studentName}' 학생이 성공적으로 추가되었습니다!`,
            newStudent: {
                id: result.insertId, // 방금 삽입된 행의 고유 ID
                classroomId: parseInt(classroomId),
                studentName,
                studentNumber
            }
        });

    } catch (error) {
        console.error('학생 추가 중 오류 발생:', error);
        // 데이터베이스 제약 조건 위반 (예: 동일한 학급에 동일한 번호의 학생) 오류 처리
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ success: false, message: '이미 해당 학급에 같은 번호의 학생이 존재합니다.' });
        }
        res.status(500).json({ success: false, message: '서버 오류로 학생을 추가하지 못했습니다.' });
    }
};