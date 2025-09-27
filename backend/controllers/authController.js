// 임시 데이터베이스
const mockStudents = [
    { accountNumber: '5106', name: '손예지', password: '1234', role: '일반학생' },
    { accountNumber: '1001', name: '홍길동', password: '0000', role: '국세청장' },
    { accountNumber: '2002', name: '김철수', password: '1111', role: '건강지키미' }
];

// 학생 존재 여부 확인 함수
exports.checkStudent = (req, res) => {
    const { accountNumber, studentName } = req.body;
    console.log('서버가 받은 학생 확인 데이터:', accountNumber, studentName);
    
    const studentExists = mockStudents.some(
        student => student.accountNumber === accountNumber && student.name === studentName
    );

    if (studentExists) {
        res.json({ exists: true });
    } else {
        res.json({ exists: false });
    }
};

// (추가!) 최종 로그인 처리 함수
exports.login = (req, res) => {
    const { accountNumber, studentName, password } = req.body;
    console.log('서버가 받은 로그인 데이터:', accountNumber, studentName, password);

    // 1. 해당 학생 정보를 찾습니다.
    const student = mockStudents.find(
        s => s.accountNumber === accountNumber && s.name === studentName
    );

    // 2. 학생이 존재하고 비밀번호가 일치하는지 확인합니다.
    if (student && student.password === password) {
        // 성공 시, 성공 정보와 학생 이름, 역할을 함께 보내줍니다.
        res.json({ 
            success: true, 
            name: student.name,
            role: student.role 
        });
    } else {
        // 실패 시, 실패 정보와 메시지를 보냅니다.
        res.json({ 
            success: false, 
            message: '통장번호, 이름 또는 비밀번호가 일치하지 않습니다.' 
        });
    }
};