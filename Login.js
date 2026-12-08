
const jwt = require('jsonwebtoken');
require('dotenv').config();

const SECRET_KEY = process.env.SECRET_KEY;

// MIDDLEWARE PARA VERIFICAR EL TOKEN
const verificarToken = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
        return res.status(403).json({
            mensaje: "Se requiere un token de autenticacion"
        });
    }

    const token = authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({
            mensaje: "Formato de token no valido"
        });
    }

    jwt.verify(token, SECRET_KEY, (error, decoded) => {
        if (error) {
            return res.status(401).json({
                mensaje: "Token invalido o expirado"
            });
        }

        req.user = decoded;
        next();
    });
};

module.exports = verificarToken;
