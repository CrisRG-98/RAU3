const express = require('express');
const app = express();
const jwt = require('jsonwebtoken');
const session = require('express-session');
const passport = require('./passport');
const { verificarToken, verificarRol } = require('./Login');

require('dotenv').config();

const PORT = process.env.PORT || 3000;
const SECRET_KEY = process.env.SECRET_KEY;

app.use(express.json());
app.use(express.static('public'));

// ==========================================
// CONFIGURACION DE SESIONES Y PASSPORT
// ==========================================

app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        secure: false,
        sameSite: 'lax'
    }
}));

app.use(passport.initialize());
app.use(passport.session());

// ==========================================
// ARREGLO DE PERSONAJES MARVEL
// ==========================================

let personajes = [
    { id: 1, nombre: "Tony Stark", alias: "Iron Man", equipo: "Avengers", nivelPoder: 90, vivo: true },
    { id: 2, nombre: "Steve Rogers", alias: "Capitan America", equipo: "Avengers", nivelPoder: 85, vivo: true },
    { id: 3, nombre: "Natasha Romanoff", alias: "Black Widow", equipo: "Avengers", nivelPoder: 75, vivo: false },
    { id: 4, nombre: "Peter Parker", alias: "Spiderman", equipo: "Avengers", nivelPoder: 80, vivo: true },
    { id: 5, nombre: "Reed Richards", alias: "Mr Fantastico", equipo: "Fantastic Four", nivelPoder: 85, vivo: true },
    { id: 6, nombre: "Loki Laufeyson", alias: "Loki", equipo: "TVA", nivelPoder: 95, vivo: true }
];

// ==========================================
// ARREGLO DE MISIONES
// ==========================================

let misiones = [
    {
        id: 1,
        nombre: "Invasion de Nueva York",
        descripcion: "Detener la invasion de los Chitauri",
        dificultad: "Alta",
        estado: "Completada",
        recompensa: 500
    },
    {
        id: 2,
        nombre: "Rescate en Sokovia",
        descripcion: "Evacuar a los habitantes de Sokovia",
        dificultad: "Media",
        estado: "Pendiente",
        recompensa: 300
    },
    {
        id: 3,
        nombre: "Defensa de Wakanda",
        descripcion: "Proteger Wakanda de las fuerzas enemigas",
        dificultad: "Alta",
        estado: "En proceso",
        recompensa: 700
    }
];

// ==========================================
// ARREGLO DE ARTEFACTOS
// ==========================================

let artefactos = [
    {
        id: 1,
        nombre: "Guantelete del Infinito",
        tipo: "Reliquia",
        poder: "Control de las gemas del infinito",
        nivelPoder: 100,
        disponible: false
    },
    {
        id: 2,
        nombre: "Mjolnir",
        tipo: "Arma",
        poder: "Control del trueno",
        nivelPoder: 95,
        disponible: true
    },
    {
        id: 3,
        nombre: "Escudo del Capitan America",
        tipo: "Defensa",
        poder: "Resistencia al impacto",
        nivelPoder: 85,
        disponible: true
    }
];

// ==========================================
// RUTAS DE PERSONAJES
// ==========================================

// CONSULTAR UN PERSONAJE POR ID
app.get('/api/personajes/:id', (req, res) => {
    const id = parseInt(req.params.id);

    if (isNaN(id) || id <= 0) {
        return res.status(400).json({ mensaje: "El ID debe ser un numero valido" });
    }

    const personaje = personajes.find(p => p.id === id);

    if (!personaje) {
        return res.status(404).json({ mensaje: "Personaje no encontrado" });
    }

    res.status(200).json(personaje);
});

// AGREGAR UN PERSONAJE
app.post('/api/personajes', verificarToken, verificarRol('Administrador', 'Agente'), (req, res) => {

    const { nombre, alias, equipo, nivelPoder, vivo } = req.body;

    // VALIDAR CAMPOS OBLIGATORIOS
    if (!nombre || !alias || !equipo) {
        return res.status(400).json({
            mensaje: "Nombre, alias y equipo son obligatorios"
        });
    }

    // VALIDAR QUE LOS TEXTOS SEAN CORRECTOS
    if (
        typeof nombre !== 'string' || !nombre.trim() ||
        typeof alias !== 'string' || !alias.trim() ||
        typeof equipo !== 'string' || !equipo.trim()
    ) {
        return res.status(400).json({
            mensaje: "Los campos nombre, alias y equipo deben contener texto valido"
        });
    }

    // VALIDAR NIVEL DE PODER
    if (
        typeof nivelPoder !== 'number' ||
        nivelPoder < 0 ||
        nivelPoder > 100
    ) {
        return res.status(400).json({
            mensaje: "El nivel de poder debe ser un numero entre 0 y 100"
        });
    }

    // VALIDAR ESTADO DEL PERSONAJE
    if (vivo !== undefined && typeof vivo !== 'boolean') {
        return res.status(400).json({
            mensaje: "El estado debe ser true o false"
        });
    }

    // VERIFICAR QUE EL ALIAS NO EXISTA
    const existeAlias = personajes.some(p =>
        p.alias.toLowerCase() === alias.trim().toLowerCase()
    );

    if (existeAlias) {
        return res.status(409).json({
            mensaje: "El alias ya existe"
        });
    }

    // CREAR NUEVO PERSONAJE
    const nuevoPersonaje = {
        id: personajes.length > 0
            ? Math.max(...personajes.map(p => p.id)) + 1
            : 1,
        nombre: nombre.trim(),
        alias: alias.trim(),
        equipo: equipo.trim(),
        nivelPoder,
        vivo: vivo !== undefined ? vivo : true
    };

    // GUARDAR PERSONAJE
    personajes.push(nuevoPersonaje);

    res.status(201).json(nuevoPersonaje);
});

// CONSULTAR TODOS LOS PERSONAJES
app.get('/api/personajes', (req, res) => {
    let resultado = [...personajes];
    const { equipo, vivo, sort, order } = req.query;

    if (equipo) {
        resultado = resultado.filter(p =>
            p.equipo.toLowerCase() === equipo.toLowerCase()
        );
    }

    if (vivo !== undefined) {
        if (vivo !== 'true' && vivo !== 'false') {
            return res.status(400).json({ mensaje: "El filtro vivo debe ser true o false" });
        }

        resultado = resultado.filter(p => p.vivo === (vivo === 'true'));
    }

    if (sort) {
        const camposPermitidos = ['nombre', 'alias', 'equipo', 'nivelPoder', 'vivo'];

        if (!camposPermitidos.includes(sort)) {
            return res.status(400).json({ mensaje: "Campo de ordenamiento no valido" });
        }

        const orden = order === 'desc' ? -1 : 1;

        resultado.sort((a, b) => {
            if (a[sort] < b[sort]) return -1 * orden;
            if (a[sort] > b[sort]) return 1 * orden;
            return 0;
        });
    }

    res.status(200).json(resultado);
});

// REEMPLAZAR UN PERSONAJE COMPLETO
app.put('/api/personajes/:id', verificarToken, verificarRol('Administrador'), (req, res) => {
    const id = parseInt(req.params.id);
    const { nombre, alias, equipo, nivelPoder, vivo } = req.body;

    if (isNaN(id) || id <= 0) {
        return res.status(400).json({ mensaje: "El ID debe ser un numero valido" });
    }

    const indice = personajes.findIndex(p => p.id === id);

    if (indice === -1) {
        return res.status(404).json({ mensaje: "Personaje no encontrado" });
    }

    if (!nombre || !alias || !equipo) {
        return res.status(400).json({ mensaje: "Nombre, alias y equipo son obligatorios" });
    }

    if (typeof nivelPoder !== 'number' || nivelPoder < 0 || nivelPoder > 100) {
        return res.status(400).json({ mensaje: "El nivel de poder debe ser un numero entre 0 y 100" });
    }

    if (vivo !== undefined && typeof vivo !== 'boolean') {
        return res.status(400).json({ mensaje: "El campo vivo debe ser true o false" });
    }

    const existeAlias = personajes.some(p =>
        p.id !== id && p.alias.toLowerCase() === alias.toLowerCase()
    );

    if (existeAlias) {
        return res.status(409).json({ mensaje: "El alias ya existe" });
    }

    personajes[indice] = {
        id,
        nombre,
        alias,
        equipo,
        nivelPoder,
        vivo: vivo !== undefined ? vivo : true
    };

    res.status(200).json(personajes[indice]);
});

// MODIFICAR PARCIALMENTE UN PERSONAJE
app.patch('/api/personajes/:id', verificarToken, verificarRol('Administrador'), (req, res) => {
    const id = parseInt(req.params.id);

    if (isNaN(id) || id <= 0) {
        return res.status(400).json({ mensaje: "El ID debe ser un numero valido" });
    }

    const personaje = personajes.find(p => p.id === id);

    if (!personaje) {
        return res.status(404).json({ mensaje: "Personaje no encontrado" });
    }

    const camposPermitidos = ['nombre', 'alias', 'equipo', 'nivelPoder', 'vivo'];
    const camposRecibidos = Object.keys(req.body);

    if (camposRecibidos.length === 0) {
        return res.status(400).json({ mensaje: "Debes enviar al menos un campo para modificar" });
    }

    for (const campo of camposRecibidos) {
        if (!camposPermitidos.includes(campo)) {
            return res.status(400).json({ mensaje: `El campo ${campo} no esta permitido` });
        }
    }

    for (const campo of ['nombre', 'alias', 'equipo']) {
        if (req.body[campo] !== undefined &&
            (typeof req.body[campo] !== 'string' || !req.body[campo].trim())) {
            return res.status(400).json({ mensaje: `El campo ${campo} debe ser un texto valido` });
        }
    }

    if (req.body.nivelPoder !== undefined &&
        (typeof req.body.nivelPoder !== 'number' || req.body.nivelPoder < 0 || req.body.nivelPoder > 100)) {
        return res.status(400).json({ mensaje: "El nivel de poder debe ser un numero entre 0 y 100" });
    }

    if (req.body.vivo !== undefined && typeof req.body.vivo !== 'boolean') {
        return res.status(400).json({ mensaje: "El campo vivo debe ser true o false" });
    }

    if (req.body.alias !== undefined) {
        const alias = req.body.alias.trim();

        const existeAlias = personajes.some(p =>
            p.id !== id && p.alias.toLowerCase() === alias.toLowerCase()
        );

        if (existeAlias) {
            return res.status(409).json({ mensaje: "El alias ya existe" });
        }
    }

    const datosActualizados = { ...req.body };

    for (const campo of ['nombre', 'alias', 'equipo']) {
        if (datosActualizados[campo] !== undefined) {
            datosActualizados[campo] = datosActualizados[campo].trim();
        }
    }

    Object.assign(personaje, datosActualizados);
    res.status(200).json(personaje);
});

// ELIMINAR UN PERSONAJE
app.delete('/api/personajes/:id', verificarToken, verificarRol('Administrador'), (req, res) => {
    const id = parseInt(req.params.id);

    if (isNaN(id) || id <= 0) {
        return res.status(400).json({ mensaje: "El ID debe ser un numero valido" });
    }

    const indice = personajes.findIndex(p => p.id === id);

    if (indice === -1) {
        return res.status(404).json({ mensaje: "Personaje no encontrado" });
    }

    personajes.splice(indice, 1);
    res.status(200).json({ mensaje: "Personaje eliminado correctamente" });
});
// ==========================================
// RUTAS DE MISIONES
// ==========================================

// CONSULTAR TODAS LAS MISIONES
app.get('/api/misiones', (req, res) => {
    let resultado = [...misiones];
    const { estado, dificultad } = req.query;

    const estadosPermitidos = ['Pendiente', 'En proceso', 'Completada'];
    const dificultadesPermitidas = ['Baja', 'Media', 'Alta'];

    if (estado !== undefined) {
        if (typeof estado !== 'string' ||
            !estadosPermitidos.some(e => e.toLowerCase() === estado.toLowerCase())) {
            return res.status(400).json({
                mensaje: "El estado debe ser Pendiente, En proceso o Completada"
            });
        }

        resultado = resultado.filter(m =>
            m.estado.toLowerCase() === estado.toLowerCase()
        );
    }

    if (dificultad !== undefined) {
        if (typeof dificultad !== 'string' ||
            !dificultadesPermitidas.some(d => d.toLowerCase() === dificultad.toLowerCase())) {
            return res.status(400).json({
                mensaje: "La dificultad debe ser Baja, Media o Alta"
            });
        }

        resultado = resultado.filter(m =>
            m.dificultad.toLowerCase() === dificultad.toLowerCase()
        );
    }

    res.status(200).json(resultado);
});

// CONSULTAR UNA MISION POR ID
app.get('/api/misiones/:id', (req, res) => {
    const id = parseInt(req.params.id);

    if (isNaN(id) || id <= 0) {
        return res.status(400).json({ mensaje: "El ID debe ser un numero valido" });
    }

    const mision = misiones.find(m => m.id === id);

    if (!mision) {
        return res.status(404).json({ mensaje: "Mision no encontrada" });
    }

    res.status(200).json(mision);
});

// AGREGAR UNA MISION
app.post('/api/misiones', verificarToken, verificarRol('Administrador', 'Agente'), (req, res) => {
    const { nombre, descripcion, dificultad, estado, recompensa } = req.body;

    if (!nombre || !descripcion || !dificultad || !estado || recompensa === undefined) {
        return res.status(400).json({ mensaje: "Todos los campos son obligatorios" });
    }

    if (!['Baja', 'Media', 'Alta'].includes(dificultad)) {
        return res.status(400).json({ mensaje: "La dificultad debe ser Baja, Media o Alta" });
    }

    if (!['Pendiente', 'En proceso', 'Completada'].includes(estado)) {
        return res.status(400).json({ mensaje: "El estado no es valido" });
    }

    if (typeof recompensa !== 'number' || recompensa < 0) {
        return res.status(400).json({ mensaje: "La recompensa debe ser un numero mayor o igual a 0" });
    }

    const nuevaMision = {
        id: misiones.length > 0 ? Math.max(...misiones.map(m => m.id)) + 1 : 1,
        nombre,
        descripcion,
        dificultad,
        estado,
        recompensa
    };

    misiones.push(nuevaMision);
    res.status(201).json(nuevaMision);
});

// REEMPLAZAR UNA MISION COMPLETA
app.put('/api/misiones/:id', verificarToken, verificarRol('Administrador'), (req, res) => {
    const id = parseInt(req.params.id);
    const { nombre, descripcion, dificultad, estado, recompensa } = req.body;

    if (isNaN(id) || id <= 0) {
        return res.status(400).json({ mensaje: "El ID debe ser un numero valido" });
    }

    const indice = misiones.findIndex(m => m.id === id);

    if (indice === -1) {
        return res.status(404).json({ mensaje: "Mision no encontrada" });
    }

    if (!nombre || !descripcion || !dificultad || !estado || recompensa === undefined) {
        return res.status(400).json({ mensaje: "Todos los campos son obligatorios" });
    }

    if (!['Baja', 'Media', 'Alta'].includes(dificultad)) {
        return res.status(400).json({ mensaje: "La dificultad debe ser Baja, Media o Alta" });
    }

    if (!['Pendiente', 'En proceso', 'Completada'].includes(estado)) {
        return res.status(400).json({ mensaje: "El estado no es valido" });
    }

    if (typeof recompensa !== 'number' || recompensa < 0) {
        return res.status(400).json({ mensaje: "La recompensa debe ser un numero mayor o igual a 0" });
    }

    misiones[indice] = {
        id,
        nombre,
        descripcion,
        dificultad,
        estado,
        recompensa
    };

    res.status(200).json(misiones[indice]);
});

// MODIFICAR PARCIALMENTE UNA MISION
app.patch('/api/misiones/:id', verificarToken, verificarRol('Administrador'), (req, res) => {
    const id = parseInt(req.params.id);

    if (isNaN(id) || id <= 0) {
        return res.status(400).json({ mensaje: "El ID debe ser un numero valido" });
    }

    const mision = misiones.find(m => m.id === id);

    if (!mision) {
        return res.status(404).json({ mensaje: "Mision no encontrada" });
    }

    const camposPermitidos = ['nombre', 'descripcion', 'dificultad', 'estado', 'recompensa'];
    const camposRecibidos = Object.keys(req.body);

    if (camposRecibidos.length === 0) {
        return res.status(400).json({ mensaje: "Debes enviar al menos un campo para modificar" });
    }

    for (const campo of camposRecibidos) {
        if (!camposPermitidos.includes(campo)) {
            return res.status(400).json({ mensaje: `El campo ${campo} no esta permitido` });
        }
    }

    for (const campo of ['nombre', 'descripcion']) {
        if (req.body[campo] !== undefined &&
            (typeof req.body[campo] !== 'string' || !req.body[campo].trim())) {
            return res.status(400).json({ mensaje: `El campo ${campo} debe ser un texto valido` });
        }
    }

    if (req.body.dificultad !== undefined &&
        !['Baja', 'Media', 'Alta'].includes(req.body.dificultad)) {
        return res.status(400).json({ mensaje: "La dificultad debe ser Baja, Media o Alta" });
    }

    if (req.body.estado !== undefined &&
        !['Pendiente', 'En proceso', 'Completada'].includes(req.body.estado)) {
        return res.status(400).json({ mensaje: "El estado no es valido" });
    }

    if (req.body.recompensa !== undefined &&
        (typeof req.body.recompensa !== 'number' || req.body.recompensa < 0)) {
        return res.status(400).json({ mensaje: "La recompensa debe ser un numero mayor o igual a 0" });
    }

    const datosActualizados = { ...req.body };

    for (const campo of ['nombre', 'descripcion']) {
        if (datosActualizados[campo] !== undefined) {
            datosActualizados[campo] = datosActualizados[campo].trim();
        }
    }

    Object.assign(mision, datosActualizados);
    res.status(200).json(mision);
});

// ELIMINAR UNA MISION
app.delete('/api/misiones/:id', verificarToken, verificarRol('Administrador'), (req, res) => {
    const id = parseInt(req.params.id);

    if (isNaN(id) || id <= 0) {
        return res.status(400).json({ mensaje: "El ID debe ser un numero valido" });
    }

    const indice = misiones.findIndex(m => m.id === id);

    if (indice === -1) {
        return res.status(404).json({ mensaje: "Mision no encontrada" });
    }

    misiones.splice(indice, 1);
    res.status(200).json({ mensaje: "Mision eliminada correctamente" });
});
// ==========================================
// RUTAS DE ARTEFACTOS
// ==========================================

// CONSULTAR TODOS LOS ARTEFACTOS
app.get('/api/artefactos', (req, res) => {
    let resultado = [...artefactos];
    const { tipo, disponible } = req.query;

    if (tipo) {
        resultado = resultado.filter(a =>
            a.tipo.toLowerCase() === tipo.toLowerCase()
        );
    }

    if (disponible !== undefined) {
        if (disponible !== 'true' && disponible !== 'false') {
            return res.status(400).json({
                mensaje: "El filtro disponible debe ser true o false"
            });
        }

        resultado = resultado.filter(a =>
            a.disponible === (disponible === 'true')
        );
    }

    res.status(200).json(resultado);
});

// CONSULTAR UN ARTEFACTO POR ID
app.get('/api/artefactos/:id', (req, res) => {
    const id = parseInt(req.params.id);

    if (isNaN(id) || id <= 0) {
        return res.status(400).json({
            mensaje: "El ID debe ser un numero valido"
        });
    }

    const artefacto = artefactos.find(a => a.id === id);

    if (!artefacto) {
        return res.status(404).json({
            mensaje: "Artefacto no encontrado"
        });
    }

    res.status(200).json(artefacto);
});

// AGREGAR UN ARTEFACTO
app.post('/api/artefactos', verificarToken, verificarRol('Administrador', 'Agente'), (req, res) => {
    const { nombre, tipo, poder, nivelPoder, disponible } = req.body;

    if (!nombre || !tipo || !poder || nivelPoder === undefined) {
        return res.status(400).json({
            mensaje: "Nombre, tipo, poder y nivelPoder son obligatorios"
        });
    }

    if (typeof nivelPoder !== 'number' || nivelPoder < 0 || nivelPoder > 100) {
        return res.status(400).json({
            mensaje: "El nivel de poder debe ser un numero entre 0 y 100"
        });
    }

    if (disponible !== undefined && typeof disponible !== 'boolean') {
        return res.status(400).json({
            mensaje: "El campo disponible debe ser true o false"
        });
    }

    const nuevoArtefacto = {
        id: artefactos.length > 0
            ? Math.max(...artefactos.map(a => a.id)) + 1
            : 1,
        nombre,
        tipo,
        poder,
        nivelPoder,
        disponible: disponible !== undefined ? disponible : true
    };

    artefactos.push(nuevoArtefacto);

    res.status(201).json(nuevoArtefacto);
});

// REEMPLAZAR UN ARTEFACTO COMPLETO
app.put('/api/artefactos/:id', verificarToken, verificarRol('Administrador'), (req, res) => {
    const id = parseInt(req.params.id);
    const { nombre, tipo, poder, nivelPoder, disponible } = req.body;

    if (isNaN(id) || id <= 0) {
        return res.status(400).json({
            mensaje: "El ID debe ser un numero valido"
        });
    }

    const indice = artefactos.findIndex(a => a.id === id);

    if (indice === -1) {
        return res.status(404).json({
            mensaje: "Artefacto no encontrado"
        });
    }

    if (!nombre || !tipo || !poder || nivelPoder === undefined) {
        return res.status(400).json({
            mensaje: "Nombre, tipo, poder y nivelPoder son obligatorios"
        });
    }

    if (typeof nivelPoder !== 'number' || nivelPoder < 0 || nivelPoder > 100) {
        return res.status(400).json({
            mensaje: "El nivel de poder debe ser un numero entre 0 y 100"
        });
    }

    if (disponible !== undefined && typeof disponible !== 'boolean') {
        return res.status(400).json({
            mensaje: "El campo disponible debe ser true o false"
        });
    }

    artefactos[indice] = {
        id,
        nombre,
        tipo,
        poder,
        nivelPoder,
        disponible: disponible !== undefined ? disponible : true
    };

    res.status(200).json(artefactos[indice]);
});

// MODIFICAR PARCIALMENTE UN ARTEFACTO
app.patch('/api/artefactos/:id', verificarToken, verificarRol('Administrador'), (req, res) => {
    const id = parseInt(req.params.id);

    if (isNaN(id) || id <= 0) {
        return res.status(400).json({
            mensaje: "El ID debe ser un numero valido"
        });
    }

    const artefacto = artefactos.find(a => a.id === id);

    if (!artefacto) {
        return res.status(404).json({
            mensaje: "Artefacto no encontrado"
        });
    }

    const camposPermitidos = [
        'nombre',
        'tipo',
        'poder',
        'nivelPoder',
        'disponible'
    ];

    const camposRecibidos = Object.keys(req.body);

    if (camposRecibidos.length === 0) {
        return res.status(400).json({
            mensaje: "Debes enviar al menos un campo para modificar"
        });
    }

    for (const campo of camposRecibidos) {
        if (!camposPermitidos.includes(campo)) {
            return res.status(400).json({
                mensaje: `El campo ${campo} no esta permitido`
            });
        }
    }

    for (const campo of ['nombre', 'tipo', 'poder']) {
        if (req.body[campo] !== undefined &&
            (typeof req.body[campo] !== 'string' || !req.body[campo].trim())) {
            return res.status(400).json({
                mensaje: `El campo ${campo} debe ser un texto valido`
            });
        }
    }

    if (req.body.nivelPoder !== undefined &&
        (typeof req.body.nivelPoder !== 'number' ||
            req.body.nivelPoder < 0 ||
            req.body.nivelPoder > 100)) {
        return res.status(400).json({
            mensaje: "El nivel de poder debe ser un numero entre 0 y 100"
        });
    }

    if (req.body.disponible !== undefined &&
        typeof req.body.disponible !== 'boolean') {
        return res.status(400).json({
            mensaje: "El campo disponible debe ser true o false"
        });
    }

    const datosActualizados = { ...req.body };

    for (const campo of ['nombre', 'tipo', 'poder']) {
        if (datosActualizados[campo] !== undefined) {
            datosActualizados[campo] = datosActualizados[campo].trim();
        }
    }

    Object.assign(artefacto, datosActualizados);

    res.status(200).json(artefacto);
});

// ELIMINAR UN ARTEFACTO
app.delete('/api/artefactos/:id', verificarToken, verificarRol('Administrador'), (req, res) => {
    const id = parseInt(req.params.id);

    if (isNaN(id) || id <= 0) {
        return res.status(400).json({
            mensaje: "El ID debe ser un numero valido"
        });
    }

    const indice = artefactos.findIndex(a => a.id === id);

    if (indice === -1) {
        return res.status(404).json({
            mensaje: "Artefacto no encontrado"
        });
    }

    artefactos.splice(indice, 1);

    res.status(200).json({
        mensaje: "Artefacto eliminado correctamente"
    });
});
// ==========================================
// AUTENTICACION CON GITHUB OAUTH
// ==========================================

// INICIAR SESION CON GITHUB
app.get('/auth/github',
    passport.authenticate('github', {
        scope: ['user:email']
    })
);

// RESPUESTA DE GITHUB Y GENERACION DEL JWT
app.get('/auth/github/callback',
    passport.authenticate('github', {
        failureRedirect: '/auth/github/error'
    }),
    (req, res) => {

        // ASIGNAR ROL SEGUN EL ID DE GITHUB
        const rol = String(req.user.id) === String(process.env.ADMIN_GITHUB_ID)
            ? 'Administrador'
            : 'Agente';

        // GENERAR TOKEN JWT
        const token = jwt.sign(
            {
                id: req.user.id,
                usuario: req.user.usuario,
                rol: rol
            },
            SECRET_KEY,
            { expiresIn: '1h' }
        );

        // REGRESAR AL USUARIO A LA INTERFAZ
        res.redirect('/#token=' + encodeURIComponent(token));
    }
);

// ERROR DE AUTENTICACION
app.get('/auth/github/error', (req, res) => {
    res.status(401).json({
        mensaje: 'No se pudo completar la autenticacion con GitHub'
    });
});

// ==========================================
// LOGIN ORIGINAL CON JWT
// ==========================================

//app.post('/api/login', (req, res) => {
    //const { usuario, password } = req.body;

    //if (usuario === 'admin' && password === 'admin123') {
        //const token = jwt.sign(
            //{ usuario: "admin", rol: "Administrador" },
            //SECRET_KEY,
            //{ expiresIn: '5m' }
        //);

        //return res.status(200).json({ token });
    //}

    //res.status(401).json({ mensaje: "Credenciales incorrectas" });
//});

// ==========================================
// INICIAR SERVIDOR
// ==========================================

app.listen(PORT, () => {
    console.log(`Servidor ejecutandose en el puerto ${PORT}`);
});