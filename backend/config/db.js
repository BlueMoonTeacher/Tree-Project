const mysql = require('mysql2/promise');

// 1. 데이터베이스 연결 정보를 담는 객체
// 나중에 이 부분을 별도의 설정 파일로 분리하면 더 안전합니다.
const dbConfig = {
    host: '34.64.82.5', 
    user: 'treeproject_admin',
    password: 'Skfkd^^rkwhr13',
    database: 'tree_project_db', // 데이터베이스를 만든 후 이 줄의 주석을 해제합니다.
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
};

// 2. 데이터베이스 연결 풀(Pool) 생성
const pool = mysql.createPool(dbConfig);

// 3. (추가!) 서버가 시작될 때 연결을 테스트하고,
//    다른 파일들이 데이터베이스와 쉽게 통신할 수 있도록 함수를 만들어 내보냅니다.
module.exports = {
    // getConnection 함수는 이제 여기서 직접 제공합니다.
    getConnection: async () => {
        const connection = await pool.getConnection();
        return connection;
    },
    // 간단한 쿼리를 위한 헬퍼 함수 (나중에 유용하게 쓰입니다)
    query: async (sql, params) => {
        const connection = await pool.getConnection();
        try {
            const [rows] = await connection.query(sql, params);
            return rows;
        } finally {
            connection.release(); // 쿼리가 끝나면 항상 연결을 풀로 반환
        }
    }
};