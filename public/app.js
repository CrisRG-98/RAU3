
/* ==========================================
   NAVEGACION ENTRE SECCIONES
========================================== */

const botones = document.querySelectorAll(".nav-button");
const secciones = document.querySelectorAll(".content-section");

botones.forEach((boton) => {
    boton.addEventListener("click", () => {
        botones.forEach(item => item.classList.remove("active"));
        secciones.forEach(seccion => seccion.classList.remove("active"));

        boton.classList.add("active");

        const nombreSeccion = boton.dataset.section;
        const seccionSeleccionada = document.getElementById(nombreSeccion);

        if (seccionSeleccionada) {
            seccionSeleccionada.classList.add("active");
        }
    });
});


/* ==========================================
   FUNCIONES GENERALES
========================================== */

function escaparHTML(texto) {
    return String(texto ?? "").replace(/[&<>"']/g, caracter => {
        const equivalencias = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return equivalencias[caracter];
    });
}

function actualizarContador(id, cantidad) {
    document.getElementById(id).textContent = cantidad;
}


/* ==========================================
   PETICIONES CON TOKEN JWT
========================================== */

async function fetchConToken(url, opciones = {}) {
    const token = sessionStorage.getItem("token");

    const headers = {
        ...(opciones.headers || {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {})
    };

    return fetch(url, {
        ...opciones,
        headers
    });
}


/* ==========================================
   AUTENTICACION Y MANEJO DE SESION
========================================== */

// OBTENER DATOS DEL TOKEN

function obtenerDatosSesion() {
    const token = sessionStorage.getItem("token");

    if (!token) return null;

    try {
        const partesToken = token.split(".");

        if (partesToken.length !== 3) return null;

        const contenido = partesToken[1]
            .replace(/-/g, "+")
            .replace(/_/g, "/");

        const contenidoCompleto = contenido.padEnd(
            Math.ceil(contenido.length / 4) * 4,
            "="
        );

        const datosUsuario = JSON.parse(atob(contenidoCompleto));

        if (datosUsuario.exp * 1000 <= Date.now()) return null;

        return datosUsuario;

    } catch (error) {
        console.error("Error al leer el token:", error);
        return null;
    }
}


// COMPROBAR SI EL USUARIO ES ADMINISTRADOR

function esAdministrador() {
    const usuario = obtenerDatosSesion();
    return usuario?.rol === "Administrador";
}


// COMPROBAR SI EL USUARIO PUEDE REGISTRAR

function puedeRegistrar() {
    const usuario = obtenerDatosSesion();

    return usuario?.rol === "Administrador" ||
           usuario?.rol === "Agente";
}


// RECUPERAR JWT DESPUES DE INICIAR SESION CON GITHUB

function recuperarSesion() {
    const parametros = new URLSearchParams(
        window.location.hash.substring(1)
    );

    const tokenURL = parametros.get("token");

    if (tokenURL) {
        sessionStorage.setItem("token", tokenURL);

        history.replaceState(
            null,
            document.title,
            window.location.pathname + window.location.search
        );
    }

    actualizarInterfazSesion();
}


// ACTUALIZAR INFORMACION DEL USUARIO

function actualizarInterfazSesion() {
    const loginLink = document.getElementById("login-link");
    const userInfo = document.getElementById("user-info");
    const userName = document.getElementById("user-name");
    const userRole = document.getElementById("user-role");

    const datosUsuario = obtenerDatosSesion();

    if (!datosUsuario) {
        sessionStorage.removeItem("token");
        loginLink.hidden = false;
        userInfo.hidden = true;
        return;
    }

    userName.textContent = "Usuario: " + datosUsuario.usuario;
    userRole.textContent = "Rol: " + datosUsuario.rol;

    loginLink.hidden = true;
    userInfo.hidden = false;
    userInfo.style.display = "flex";
}


// CERRAR SESION

document.getElementById("logout-button").addEventListener("click", () => {
    sessionStorage.removeItem("token");
    actualizarInterfazSesion();
    location.reload();
});


/* ==========================================
   REGISTRAR NUEVO PERSONAJE
========================================== */

const formularioPersonaje =
    document.getElementById("formulario-personaje");

formularioPersonaje.addEventListener("submit", async (event) => {
    event.preventDefault();

    const mensaje = document.getElementById("mensaje-personaje");

    if (!puedeRegistrar()) {
        mensaje.textContent =
            "Debes iniciar sesión con un rol autorizado para registrar personajes.";
        mensaje.style.color = "#ff4444";
        return;
    }

    const nuevoPersonaje = {
        nombre: document.getElementById("nombre-personaje").value.trim(),
        alias: document.getElementById("alias-personaje").value.trim(),
        equipo: document.getElementById("equipo-personaje").value.trim(),
        nivelPoder: Number(
            document.getElementById("poder-personaje").value
        ),
        vivo: document.getElementById("estado-personaje").value === "true"
    };

    try {
        const respuesta = await fetchConToken("/api/personajes", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(nuevoPersonaje)
        });

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(
                resultado.mensaje || "No se pudo registrar el personaje."
            );
        }

        mensaje.textContent =
            resultado.mensaje || "Personaje registrado correctamente.";
        mensaje.style.color = "#4caf50";

        formularioPersonaje.reset();
        await cargarPersonajes();

    } catch (error) {
        mensaje.textContent = error.message;
        mensaje.style.color = "#ff4444";
        console.error("Error al registrar personaje:", error);
    }
});


/* ==========================================
   EDITAR PERSONAJE
========================================== */

async function editarPersonaje(personaje) {
    if (!esAdministrador()) {
        alert("No tienes permisos para editar personajes.");
        return;
    }

    const nombre = prompt("Nuevo nombre:", personaje.nombre);
    if (nombre === null) return;

    const alias = prompt("Nuevo alias:", personaje.alias);
    if (alias === null) return;

    const equipo = prompt("Nuevo equipo:", personaje.equipo);
    if (equipo === null) return;

    const nivelPoder = prompt(
        "Nuevo nivel de poder (0 a 100):",
        personaje.nivelPoder
    );
    if (nivelPoder === null) return;

    const estado = prompt(
        "Estado del personaje: escribe true para vivo o false para fallecido.",
        String(personaje.vivo)
    );
    if (estado === null) return;

    if (!nombre.trim() || !alias.trim() || !equipo.trim()) {
        alert("Todos los campos de texto son obligatorios.");
        return;
    }

    const poder = Number(nivelPoder);

    if (
        nivelPoder.trim() === "" ||
        !Number.isFinite(poder) ||
        poder < 0 ||
        poder > 100
    ) {
        alert("El nivel de poder debe ser un número entre 0 y 100.");
        return;
    }

    if (
        estado.trim().toLowerCase() !== "true" &&
        estado.trim().toLowerCase() !== "false"
    ) {
        alert("El estado debe ser true o false.");
        return;
    }

    const personajeActualizado = {
        nombre: nombre.trim(),
        alias: alias.trim(),
        equipo: equipo.trim(),
        nivelPoder: poder,
        vivo: estado.trim().toLowerCase() === "true"
    };

    try {
        const respuesta = await fetchConToken(
            `/api/personajes/${personaje.id}`,
            {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(personajeActualizado)
            }
        );

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(
                resultado.mensaje || "No se pudo actualizar el personaje."
            );
        }

        alert(resultado.mensaje || "Personaje actualizado correctamente.");
        await cargarPersonajes();

    } catch (error) {
        alert(error.message);
        console.error("Error al editar personaje:", error);
    }
}


/* ==========================================
   ELIMINAR PERSONAJE
========================================== */

async function eliminarPersonaje(personaje) {
    if (!esAdministrador()) {
        alert("No tienes permisos para eliminar personajes.");
        return;
    }

    const confirmar = confirm(
        `¿Estás seguro de eliminar a ${personaje.alias}?`
    );

    if (!confirmar) return;

    try {
        const respuesta = await fetchConToken(
            `/api/personajes/${personaje.id}`,
            {
                method: "DELETE"
            }
        );

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(
                resultado.mensaje || "No se pudo eliminar el personaje."
            );
        }

        alert(resultado.mensaje || "Personaje eliminado correctamente.");
        await cargarPersonajes();

    } catch (error) {
        alert(error.message);
        console.error("Error al eliminar personaje:", error);
    }
}


/* ==========================================
   CATALOGO DE PERSONAJES
========================================== */

const catalogoPersonajes = {
    "iron man": "Iron_Man",
    "capitan america": "Captain_America",
    "black widow": "Black_Widow_(Natasha_Romanova)",
    "spiderman": "Spider-Man",
    "mr fantastico": "Mister_Fantastic",
    "mister fantastic": "Mister_Fantastic",
    "loki": "Loki_(Marvel_Comics)"
};


/* ==========================================
   OBTENER IMAGEN DEL PERSONAJE
========================================== */

async function obtenerImagenPersonaje(alias) {
    const aliasNormalizado = alias
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();

    try {
        // IMAGEN ESPECIFICA DE CAPITAN AMERICA

        if (aliasNormalizado === "capitan america") {
            const parametros = new URLSearchParams({
                action: "query",
                titles: "File:Chris Evans as Steve Rogers aka Captain America (34407349161).jpg",
                prop: "imageinfo",
                iiprop: "url",
                iiurlwidth: "500",
                format: "json",
                origin: "*"
            });

            const respuesta = await fetch(
                `https://commons.wikimedia.org/w/api.php?${parametros}`
            );

            if (!respuesta.ok) return null;

            const datos = await respuesta.json();
            const paginas = datos.query?.pages || {};
            const pagina = Object.values(paginas)[0];

            return pagina?.imageinfo?.[0]?.thumburl || null;
        }

        // IMAGENES DE LOS DEMAS PERSONAJES

        const pagina = catalogoPersonajes[aliasNormalizado];

        if (!pagina) return null;

        const respuesta = await fetch(
            `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(pagina)}`
        );

        if (!respuesta.ok) return null;

        const datos = await respuesta.json();

        if (datos.type !== "standard") return null;

        const descripcion =
            `${datos.description || ""} ${datos.extract || ""}`.toLowerCase();

        if (!descripcion.includes("marvel comics")) return null;

        return datos.thumbnail?.source || null;

    } catch (error) {
        console.error(`Error obteniendo imagen de ${alias}:`, error);
        return null;
    }
}


/* ==========================================
   CARGAR PERSONAJES
========================================== */

async function cargarPersonajes() {
    const contenedor = document.getElementById("lista-personajes");

    try {
        const respuesta = await fetch("/api/personajes");

        if (!respuesta.ok) {
            throw new Error("Error al consultar personajes");
        }

        const personajes = await respuesta.json();

        contenedor.innerHTML = "";

        actualizarContador("total-personajes", personajes.length);

        for (const personaje of personajes) {
            const tarjeta = document.createElement("article");
            tarjeta.className = "card character-card";

            tarjeta.innerHTML = `
                <div class="character-image">
                    <div class="image-placeholder">🦸</div>
                </div>

                <h3>${escaparHTML(personaje.alias)}</h3>

                <p>
                    <strong>Nombre:</strong>
                    ${escaparHTML(personaje.nombre)}
                </p>

                <p>
                    <strong>Equipo:</strong>
                    ${escaparHTML(personaje.equipo)}
                </p>

                <p>
                    <strong>Nivel de poder:</strong>
                    ${escaparHTML(personaje.nivelPoder)}/100
                </p>

                <p>
                    <strong>Estado:</strong>
                    ${personaje.vivo ? "Vivo" : "Fallecido"}
                </p>
            `;

            if (esAdministrador()) {
                const botonesAccion = document.createElement("div");
                botonesAccion.className = "character-actions";

                botonesAccion.innerHTML = `
                    <button type="button" class="btn-editar">
                        Editar
                    </button>

                    <button type="button" class="btn-eliminar">
                        Eliminar
                    </button>
                `;

                botonesAccion
                    .querySelector(".btn-editar")
                    .addEventListener("click", () => editarPersonaje(personaje));

                botonesAccion
                    .querySelector(".btn-eliminar")
                    .addEventListener("click", () => eliminarPersonaje(personaje));

                tarjeta.appendChild(botonesAccion);
            }

            contenedor.appendChild(tarjeta);

            const imagenURL = await obtenerImagenPersonaje(personaje.alias);

            if (imagenURL) {
                const espacioImagen =
                    tarjeta.querySelector(".character-image");

                const marcador =
                    espacioImagen.querySelector(".image-placeholder");

                const imagen = document.createElement("img");

                imagen.src = imagenURL;
                imagen.alt = `Imagen de ${personaje.alias}`;
                imagen.loading = "lazy";

                imagen.onload = () => marcador.remove();
                imagen.onerror = () => imagen.remove();

                espacioImagen.prepend(imagen);
            }
        }

    } catch (error) {
        contenedor.innerHTML = "<p>Error al cargar los personajes.</p>";
        console.error(error);
    }
}


/* ==========================================
   REGISTRAR NUEVA MISION
========================================== */

const formularioMision =
    document.getElementById("formulario-mision");

formularioMision.addEventListener("submit", async (event) => {
    event.preventDefault();

    const mensaje = document.getElementById("mensaje-mision");

    if (!puedeRegistrar()) {
        mensaje.textContent =
            "Debes iniciar sesión con GitHub como Administrador o Agente para registrar misiones.";
        mensaje.style.color = "#ff4444";
        return;
    }

    const nuevaMision = {
        nombre: document.getElementById("nombre-mision").value.trim(),
        descripcion: document.getElementById("descripcion-mision").value.trim(),
        dificultad: document.getElementById("dificultad-mision").value,
        estado: document.getElementById("estado-mision").value,
        recompensa: Number(
            document.getElementById("recompensa-mision").value
        )
    };

    try {
        const respuesta = await fetchConToken("/api/misiones", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(nuevaMision)
        });

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(
                resultado.mensaje || "No se pudo registrar la misión."
            );
        }

        mensaje.textContent =
            resultado.mensaje || "Misión registrada correctamente.";
        mensaje.style.color = "#4caf50";

        formularioMision.reset();
        await cargarMisiones();

    } catch (error) {
        mensaje.textContent = error.message;
        mensaje.style.color = "#ff4444";
        console.error("Error al registrar misión:", error);
    }
});


/* ==========================================
   EDITAR MISION
========================================== */

async function editarMision(mision) {
    if (!esAdministrador()) {
        alert("No tienes permisos para editar misiones.");
        return;
    }

    const nombre = prompt("Nuevo nombre de la misión:", mision.nombre);
    if (nombre === null) return;

    const descripcion = prompt("Nueva descripción:", mision.descripcion);
    if (descripcion === null) return;

    const dificultad = prompt(
        "Nueva dificultad: Baja, Media o Alta.",
        mision.dificultad
    );
    if (dificultad === null) return;

    const estado = prompt(
        "Nuevo estado: Pendiente, En proceso o Completada.",
        mision.estado
    );
    if (estado === null) return;

    const recompensa = prompt("Nueva recompensa:", mision.recompensa);
    if (recompensa === null) return;

    const dificultadesPermitidas = ["Baja", "Media", "Alta"];
    const estadosPermitidos = ["Pendiente", "En proceso", "Completada"];

    const dificultadNormalizada = dificultadesPermitidas.find(
        valor => valor.toLowerCase() === dificultad.trim().toLowerCase()
    );

    const estadoNormalizado = estadosPermitidos.find(
        valor => valor.toLowerCase() === estado.trim().toLowerCase()
    );

    const recompensaNumerica = Number(recompensa);

    if (!nombre.trim() || !descripcion.trim()) {
        alert("El nombre y la descripción son obligatorios.");
        return;
    }

    if (!dificultadNormalizada) {
        alert("La dificultad debe ser Baja, Media o Alta.");
        return;
    }

    if (!estadoNormalizado) {
        alert("El estado debe ser Pendiente, En proceso o Completada.");
        return;
    }

    if (
        recompensa.trim() === "" ||
        !Number.isFinite(recompensaNumerica) ||
        recompensaNumerica < 0
    ) {
        alert("La recompensa debe ser un número válido mayor o igual a cero.");
        return;
    }

    const misionActualizada = {
        nombre: nombre.trim(),
        descripcion: descripcion.trim(),
        dificultad: dificultadNormalizada,
        estado: estadoNormalizado,
        recompensa: recompensaNumerica
    };

    try {
        const respuesta = await fetchConToken(
            `/api/misiones/${mision.id}`,
            {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(misionActualizada)
            }
        );

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(
                resultado.mensaje || "No se pudo actualizar la misión."
            );
        }

        alert(resultado.mensaje || "Misión actualizada correctamente.");
        await cargarMisiones();

    } catch (error) {
        alert(error.message);
        console.error("Error al editar misión:", error);
    }
}


/* ==========================================
   ELIMINAR MISION
========================================== */

async function eliminarMision(mision) {
    if (!esAdministrador()) {
        alert("No tienes permisos para eliminar misiones.");
        return;
    }

    const confirmar = confirm(
        `¿Estás seguro de eliminar la misión "${mision.nombre}"?`
    );

    if (!confirmar) return;

    try {
        const respuesta = await fetchConToken(
            `/api/misiones/${mision.id}`,
            {
                method: "DELETE"
            }
        );

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(
                resultado.mensaje || "No se pudo eliminar la misión."
            );
        }

        alert(resultado.mensaje || "Misión eliminada correctamente.");
        await cargarMisiones();

    } catch (error) {
        alert(error.message);
        console.error("Error al eliminar misión:", error);
    }
}


/* ==========================================
   CARGAR MISIONES
========================================== */

async function cargarMisiones() {
    const contenedor = document.getElementById("lista-misiones");

    try {
        const respuesta = await fetch("/api/misiones");

        if (!respuesta.ok) {
            throw new Error("Error al consultar misiones");
        }

        const misiones = await respuesta.json();

        contenedor.innerHTML = "";

        actualizarContador("total-misiones", misiones.length);

        misiones.forEach(mision => {
            const tarjeta = document.createElement("article");
            tarjeta.className = "card";

            tarjeta.innerHTML = `
                <h3>${escaparHTML(mision.nombre)}</h3>

                <p>${escaparHTML(mision.descripcion)}</p>

                <p>
                    <strong>Dificultad:</strong>
                    ${escaparHTML(mision.dificultad)}
                </p>

                <p>
                    <strong>Estado:</strong>
                    ${escaparHTML(mision.estado)}
                </p>

                <p>
                    <strong>Recompensa:</strong>
                    ${escaparHTML(mision.recompensa)}
                </p>
            `;

            if (esAdministrador()) {
                const botonesAccion = document.createElement("div");
                botonesAccion.className = "mission-actions";

                botonesAccion.innerHTML = `
                    <button type="button" class="btn-editar-mision">
                        Editar
                    </button>

                    <button type="button" class="btn-eliminar-mision">
                        Eliminar
                    </button>
                `;

                botonesAccion
                    .querySelector(".btn-editar-mision")
                    .addEventListener("click", () => editarMision(mision));

                botonesAccion
                    .querySelector(".btn-eliminar-mision")
                    .addEventListener("click", () => eliminarMision(mision));

                tarjeta.appendChild(botonesAccion);
            }

            contenedor.appendChild(tarjeta);
        });

    } catch (error) {
        contenedor.innerHTML = "<p>Error al cargar las misiones.</p>";
        console.error(error);
    }
}


/* ==========================================
   REGISTRAR NUEVO ARTEFACTO
========================================== */

const formularioArtefacto =
    document.getElementById("formulario-artefacto");

formularioArtefacto.addEventListener("submit", async (event) => {
    event.preventDefault();

    const mensaje = document.getElementById("mensaje-artefacto");

    if (!puedeRegistrar()) {
        mensaje.textContent =
            "Debes iniciar sesión con GitHub como Administrador o Agente para registrar artefactos.";
        mensaje.style.color = "#ff4444";
        return;
    }

    const nuevoArtefacto = {
        nombre: document.getElementById("nombre-artefacto").value.trim(),
        tipo: document.getElementById("tipo-artefacto").value,
        poder: document.getElementById("poder-artefacto").value.trim(),
        nivelPoder: Number(
            document.getElementById("nivel-artefacto").value
        ),
        disponible:
            document.getElementById("disponibilidad-artefacto").value === "true"
    };

    try {
        const respuesta = await fetchConToken("/api/artefactos", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(nuevoArtefacto)
        });

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(
                resultado.mensaje || "No se pudo registrar el artefacto."
            );
        }

        mensaje.textContent =
            resultado.mensaje || "Artefacto registrado correctamente.";
        mensaje.style.color = "#4caf50";

        formularioArtefacto.reset();
        await cargarArtefactos();

    } catch (error) {
        mensaje.textContent = error.message;
        mensaje.style.color = "#ff4444";
        console.error("Error al registrar artefacto:", error);
    }
});


/* ==========================================
   EDITAR ARTEFACTO
========================================== */

async function editarArtefacto(artefacto) {
    if (!esAdministrador()) {
        alert("No tienes permisos para editar artefactos.");
        return;
    }

    const nombre = prompt("Nuevo nombre:", artefacto.nombre);
    if (nombre === null) return;

    const tipo = prompt(
        "Nuevo tipo de artefacto:",
        artefacto.tipo
    );
    if (tipo === null) return;

    const poder = prompt(
        "Nuevo poder o descripción:",
        artefacto.poder
    );
    if (poder === null) return;

    const nivelPoder = prompt(
        "Nuevo nivel de poder (0 a 100):",
        artefacto.nivelPoder
    );
    if (nivelPoder === null) return;

    const disponible = prompt(
        "Disponibilidad: escribe true para disponible o false para no disponible.",
        String(artefacto.disponible)
    );
    if (disponible === null) return;

    if (!nombre.trim() || !tipo.trim() || !poder.trim()) {
        alert("Todos los campos de texto son obligatorios.");
        return;
    }

    const nivelNumerico = Number(nivelPoder);

    if (
        nivelPoder.trim() === "" ||
        !Number.isFinite(nivelNumerico) ||
        nivelNumerico < 0 ||
        nivelNumerico > 100
    ) {
        alert("El nivel de poder debe ser un número entre 0 y 100.");
        return;
    }

    if (
        disponible.trim().toLowerCase() !== "true" &&
        disponible.trim().toLowerCase() !== "false"
    ) {
        alert("La disponibilidad debe ser true o false.");
        return;
    }

    const artefactoActualizado = {
        nombre: nombre.trim(),
        tipo: tipo.trim(),
        poder: poder.trim(),
        nivelPoder: nivelNumerico,
        disponible: disponible.trim().toLowerCase() === "true"
    };

    try {
        const respuesta = await fetchConToken(
            `/api/artefactos/${artefacto.id}`,
            {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(artefactoActualizado)
            }
        );

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(
                resultado.mensaje || "No se pudo actualizar el artefacto."
            );
        }

        alert(resultado.mensaje || "Artefacto actualizado correctamente.");
        await cargarArtefactos();

    } catch (error) {
        alert(error.message);
        console.error("Error al editar artefacto:", error);
    }
}


/* ==========================================
   ELIMINAR ARTEFACTO
========================================== */

async function eliminarArtefacto(artefacto) {
    if (!esAdministrador()) {
        alert("No tienes permisos para eliminar artefactos.");
        return;
    }

    const confirmar = confirm(
        `¿Estás seguro de eliminar el artefacto "${artefacto.nombre}"?`
    );

    if (!confirmar) return;

    try {
        const respuesta = await fetchConToken(
            `/api/artefactos/${artefacto.id}`,
            {
                method: "DELETE"
            }
        );

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(
                resultado.mensaje || "No se pudo eliminar el artefacto."
            );
        }

        alert(resultado.mensaje || "Artefacto eliminado correctamente.");
        await cargarArtefactos();

    } catch (error) {
        alert(error.message);
        console.error("Error al eliminar artefacto:", error);
    }
}


/* ==========================================
   CARGAR ARTEFACTOS
========================================== */

async function cargarArtefactos() {
    const contenedor = document.getElementById("lista-artefactos");

    try {
        const respuesta = await fetch("/api/artefactos");

        if (!respuesta.ok) {
            throw new Error("Error al consultar artefactos");
        }

        const artefactos = await respuesta.json();

        contenedor.innerHTML = "";

        actualizarContador("total-artefactos", artefactos.length);

        artefactos.forEach(artefacto => {
            const tarjeta = document.createElement("article");
            tarjeta.className = "card";

            tarjeta.innerHTML = `
                <h3>${escaparHTML(artefacto.nombre)}</h3>

                <p>
                    <strong>Tipo:</strong>
                    ${escaparHTML(artefacto.tipo)}
                </p>

                <p>
                    <strong>Poder:</strong>
                    ${escaparHTML(artefacto.poder)}
                </p>

                <p>
                    <strong>Nivel:</strong>
                    ${escaparHTML(artefacto.nivelPoder)}/100
                </p>

                <p>
                    <strong>Disponibilidad:</strong>
                    ${artefacto.disponible
                        ? "Disponible"
                        : "No disponible"}
                </p>
            `;

            if (esAdministrador()) {
                const botonesAccion = document.createElement("div");
                botonesAccion.className = "artifact-actions";

                botonesAccion.innerHTML = `
                    <button type="button" class="btn-editar-artefacto">
                        Editar
                    </button>

                    <button type="button" class="btn-eliminar-artefacto">
                        Eliminar
                    </button>
                `;

                botonesAccion
                    .querySelector(".btn-editar-artefacto")
                    .addEventListener("click", () => editarArtefacto(artefacto));

                botonesAccion
                    .querySelector(".btn-eliminar-artefacto")
                    .addEventListener("click", () => eliminarArtefacto(artefacto));

                tarjeta.appendChild(botonesAccion);
            }

            contenedor.appendChild(tarjeta);
        });

    } catch (error) {
        contenedor.innerHTML = "<p>Error al cargar los artefactos.</p>";
        console.error(error);
    }
}


/* ==========================================
   INICIAR APLICACION
========================================== */

async function iniciarAplicacion() {
    await Promise.all([
        cargarPersonajes(),
        cargarMisiones(),
        cargarArtefactos()
    ]);
}


// RECUPERAR SESION AL CARGAR LA PAGINA

recuperarSesion();


// INICIAR APLICACION

iniciarAplicacion();
