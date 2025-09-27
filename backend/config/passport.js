const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const db = require('./db'); // 데이터베이스 연결

// Passport 전략 설정
passport.use(new GoogleStrategy({
    clientID: GOOGLE_CLIENT_ID,
    clientSecret: GOOGLE_CLIENT_SECRET,
    callbackURL: "/api/auth/google/callback" // 우리가 Google Cloud에 등록한 그 주소
},
async (accessToken, refreshToken, profile, done) => {
    // Google로부터 성공적으로 프로필을 받아왔을 때 실행되는 함수
    console.log('Google profile:', profile);
    
    const email = profile.emails[0].value;
    const name = profile.displayName;
    const googleId = profile.id;

    try {
        // 1. 이미 가입한 선생님인지 확인
        let teacher = await db.query('SELECT * FROM Teachers WHERE email = ?', [email]);

        if (teacher.length > 0) {
            // 이미 존재하면, 로그인 성공 처리
            return done(null, teacher[0]);
        } else {
            // 존재하지 않으면, 새로 가입시키기
            const newTeacher = await db.query(
                'INSERT INTO Teachers (email, name, provider, providerId) VALUES (?, ?, ?, ?)',
                [email, name, 'google', googleId]
            );
            const insertedTeacher = await db.query('SELECT * FROM Teachers WHERE id = ?', [newTeacher.insertId]);
            return done(null, insertedTeacher[0]);
        }
    } catch (err) {
        return done(err, null);
    }
}));

// 사용자가 로그인 성공 시, 세션에 사용자 ID를 저장
passport.serializeUser((user, done) => {
    done(null, user.id);
});

// 페이지를 방문할 때마다, 세션에 저장된 ID로 사용자 정보를 DB에서 조회
passport.deserializeUser(async (id, done) => {
    try {
        const user = await db.query('SELECT * FROM Teachers WHERE id = ?', [id]);
        done(null, user[0]);
    } catch (err) {
        done(err, null);
    }
});

module.exports = passport;