
const jwt = require('jsonwebtoken');
require('dotenv').config();

const SECRET_KEY = process.env.SECRET_KEY;

// ==========================================
// MIDDLEWARE PARA VERIFICAR EL TOKEN
// ==========================================

const verificarToken = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
        return res.status(403).json({
            mensaje: "Se requiere un token de autenticacion"
        });
    }

    const [tipo, token] = authHeader.split(' ');

    if (tipo !== 'Bearer' || !token) {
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

// ==========================================
// MIDDLEWARE PARA VERIFICAR ROLES
// ==========================================

const verificarRol = (...rolesPermitidos) => {
    return (req, res, next) => {

        if (!req.user || !req.user.rol) {
            return res.status(403).json({
                mensaje: "No tienes un rol asignado"
            });
        }

        if (!rolesPermitidos.includes(req.user.rol)) {
            return res.status(403).json({
                mensaje: "No tienes permisos para realizar esta accion"
            });
        }

        next();
    };
};

// ==========================================
// EXPORTAR MIDDLEWARES
// ==========================================

module.exports = {
    verificarToken,
    verificarRol
};
