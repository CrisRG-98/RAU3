const passport = require('passport');
const GitHubStrategy = require('passport-github2').Strategy;
require('dotenv').config();

passport.use(
    new GitHubStrategy(
        {
            clientID: process.env.GITHUB_CLIENT_ID,
            clientSecret: process.env.GITHUB_CLIENT_SECRET,
            callbackURL: process.env.GITHUB_CALLBACK_URL
        },
        (accessToken, refreshToken, profile, done) => {
            const usuario = {
                id: profile.id,
                nombre: profile.displayName || profile.username,
                usuario: profile.username,
                proveedor: 'github'
            };

            return done(null, usuario);
        }
    )
);

passport.serializeUser((usuario, done) => {
    done(null, usuario);
});

passport.deserializeUser((usuario, done) => {
    done(null, usuario);
});

module.exports = passport;