// 데이터베이스와 통신할 수 있도록 db.js 파일을 불러옵니다.
const db = require('../config/db');

/**
 * [API] GET /api/teacher/dashboard-data
 * 현재 로그인한 선생님의 대시보드에 필요한 초기 데이터(선생님 정보, 학급 목록)를 조회합니다.
 */
exports.getDashboardData = async (req, res) => {
    
    if (!req.isAuthenticated() || !req.user) {
        return res.status(401).json({ 
            success: false, 
            message: '접근 권한이 없습니다. 로그인이 필요합니다.' 
        });
    }

    try {
        const teacherId = req.user.id;
        
        // (핵심 수정!) db.query의 결과는 [rows, fields] 형태의 배열입니다.
        // 첫 번째 요소인 rows(실제 데이터 배열)만 가져오기 위해 구조 분해 할당을 사용합니다.
        const [classrooms] = await db.query(
            'SELECT id, className FROM Classrooms WHERE teacherId = ?', 
            [teacherId]
        );

        const responseData = {
            success: true,
            teacher: {
                id: req.user.id,
                name: req.user.name,
                email: req.user.email
            },
            // 이렇게 하면 classrooms 변수는 순수한 데이터 배열이 됩니다.
            classrooms: classrooms
        };

        res.status(200).json(responseData);

    } catch (error) {
        console.error('선생님 대시보드 데이터 조회 중 오류 발생:', error);
        res.status(500).json({ 
            success: false, 
            message: '서버 내부 오류로 데이터를 불러오지 못했습니다.' 
        });
    }
};

/**
 * [API] POST /api/teacher/classrooms
 * 새로운 학급을 생성하여 데이터베이스에 저장합니다.
 */
exports.createClassroom = async (req, res) => {
    if (!req.isAuthenticated() || !req.user) {
        return res.status(401).json({ success: false, message: '로그인이 필요합니다.' });
    }

    try {
        const { className, schoolYear } = req.body;
        
        if (!className || !schoolYear) {
            return res.status(400).json({ success: false, message: '학급 이름과 학년도는 필수입니다.' });
        }

        const teacherId = req.user.id;

        const [result] = await db.query(
            'INSERT INTO Classrooms (teacherId, className, schoolYear) VALUES (?, ?, ?)',
            [teacherId, className, schoolYear]
        );

        res.status(201).json({
            success: true,
            message: `'${className}' 학급이 성공적으로 생성되었습니다!`,
            newClassroom: {
                id: result.insertId,
                className: className,
                schoolYear: schoolYear
            }
        });

    } catch (error) {
        console.error('학급 생성 중 오류 발생:', error);
        res.status(500).json({ success: false, message: '서버 오류로 학급을 생성하지 못했습니다.' });
    }
};

/**
 * [API] GET /api/teacher/classrooms/:classroomId/students
 * 특정 학급에 속한 모든 학생 목록을 조회합니다.
 */
exports.getStudentsByClassroom = async (req, res) => {
    if (!req.isAuthenticated() || !req.user) {
        return res.status(401).json({ success: false, message: '로그인이 필요합니다.' });
    }

    try {
        const { classroomId } = req.params;
        const teacherId = req.user.id;
        
        const [classroomCheck] = await db.query(
            'SELECT id FROM Classrooms WHERE id = ? AND teacherId = ?',
            [classroomId, teacherId]
        );

        if (!classroomCheck || classroomCheck.length === 0) {
            return res.status(403).json({ success: false, message: '해당 학급에 접근할 권한이 없습니다.' });
        }

        const [students] = await db.query(
            'SELECT id, studentNumber, studentName FROM Students WHERE classroomId = ? ORDER BY studentNumber ASC',
            [classroomId]
        );
        
        res.status(200).json({
            success: true,
            students: students
        });

    } catch (error) {
        console.error('학급별 학생 목록 조회 중 오류 발생:', error);
        res.status(500).json({ success: false, message: '서버 오류로 학생 정보를 가져오지 못했습니다.' });
    }
};