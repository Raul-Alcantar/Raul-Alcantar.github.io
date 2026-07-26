const boton = document.getElementById("iniciar");
const estado = document.getElementById("estado");

const notaElemento = document.getElementById("nota");


// --------------------------------------------------
// AUDIO
// --------------------------------------------------

let stream;
let audioContext;
let source;
let analyser;

let escuchando = false;
let procesandoRespuesta = false;


// --------------------------------------------------
// NOTAS
// --------------------------------------------------

const notas = [
    "Do",
    "Do#",
    "Re",
    "Re#",
    "Mi",
    "Fa",
    "Fa#",
    "Sol",
    "Sol#",
    "La",
    "La#",
    "Si"
];


// Nota objetivo
let notaObjetivo = 0;


// --------------------------------------------------
// TOLERANCIA
// --------------------------------------------------

const toleranciaCents = 50;


// --------------------------------------------------
// FILTROS
// --------------------------------------------------

const confianzaMinima = 0.65;

const lecturasNecesarias = 5;

let ultimaNotaDetectada = null;

let lecturasConsecutivas = 0;

let frecuenciaAnterior = null;

const saltoMaximo = 80;


// --------------------------------------------------
// VISUALIZACIÓN DE ONDAS
// --------------------------------------------------

// Buscamos el círculo que contiene la nota.
//
// Si tu HTML utiliza otro ID, cambia solamente
// "nota-container" por el ID correspondiente.

const notaContainer =
    document.getElementById("nota-container");


let animacionOndas;


// --------------------------------------------------
// CONECTAR BOTÓN
// --------------------------------------------------

boton.addEventListener(
    "click",
    iniciarMicrofono
);


console.log("JS conectado");


// --------------------------------------------------
// INICIAR MICRÓFONO
// --------------------------------------------------

async function iniciarMicrofono() {

    try {

        // Crear AudioContext desde el clic
        // del usuario.

        audioContext =
            new AudioContext();


        // Activarlo inmediatamente.

        if (
            audioContext.state ===
            "suspended"
        ) {

            await audioContext.resume();

        }


        console.log(
            "AudioContext:",
            audioContext.state
        );


        // Solicitar micrófono.

        stream =
            await navigator.mediaDevices.getUserMedia({

                audio: {

                    echoCancellation: false,

                    noiseSuppression: false,

                    autoGainControl: false

                }

            });


        estado.textContent =
            "Micrófono activado";


        // Crear fuente.

        source =
            audioContext.createMediaStreamSource(
                stream
            );


        // Crear analizador.

        analyser =
            audioContext.createAnalyser();


        analyser.fftSize =
            2048;


        analyser.minDecibels =
            -90;


        analyser.maxDecibels =
            -10;


        analyser.smoothingTimeConstant =
            0.1;


        source.connect(
            analyser
        );


        console.log(
            audioContext
        );


        console.log(
            source
        );


        console.log(
            analyser
        );


        nuevaNota();


        escuchando = true;


        detectarNota();


    } catch (error) {

        console.error(
            error
        );


        estado.textContent =
            "Permiso denegado";

    }

}


// --------------------------------------------------
// NUEVA NOTA
// --------------------------------------------------

function nuevaNota() {

    const notaAnterior =
        notaObjetivo;


    do {

        notaObjetivo =
            Math.floor(
                Math.random() * 12
            );

    } while (
        notaObjetivo ===
        notaAnterior
    );


    notaElemento.textContent =
        notas[notaObjetivo];


    estado.textContent =
        "🎤 Canta: " +
        notas[notaObjetivo];


    console.log(
        "Nueva nota:",
        notas[notaObjetivo]
    );


    ultimaNotaDetectada =
        null;


    lecturasConsecutivas =
        0;


    frecuenciaAnterior =
        null;

}


// --------------------------------------------------
// DETECTAR NOTA
// --------------------------------------------------

function detectarNota() {

    if (!escuchando) {

        detenerOndas();

        return;

    }


    const buffer =
        new Float32Array(
            analyser.fftSize
        );


    analyser.getFloatTimeDomainData(
        buffer
    );


    // --------------------------------------------------
    // VOLUMEN DE LA VOZ
    // --------------------------------------------------

    const volumen =
        calcularRMS(
            buffer
        );


    actualizarOndas(
        volumen
    );


    // --------------------------------------------------
    // FRECUENCIA
    // --------------------------------------------------

    const resultado =
        detectarFrecuencia(
            buffer,
            audioContext.sampleRate
        );


    if (resultado) {

        const frecuencia =
            resultado.frecuencia;


        const confianza =
            resultado.confianza;


        console.log(
            "Frecuencia:",
            frecuencia.toFixed(2),
            "Hz | Confianza:",
            confianza.toFixed(2)
        );


        // --------------------------------------------------
        // FILTRO DE SALTO
        // --------------------------------------------------

        if (
            frecuenciaAnterior !== null &&
            Math.abs(
                frecuencia -
                frecuenciaAnterior
            ) >
            saltoMaximo
        ) {

            frecuenciaAnterior =
                frecuencia;


            requestAnimationFrame(
                detectarNota
            );


            return;

        }


        frecuenciaAnterior =
            frecuencia;


        // --------------------------------------------------
        // NOTA
        // --------------------------------------------------

        const notaDetectada =
            frecuenciaANota(
                frecuencia
            );


        if (notaDetectada) {

            console.log(
                "Nota detectada:",
                notaDetectada.nombre,
                notaDetectada.octava,
                "|",
                notaDetectada.cents.toFixed(1),
                "cents"
            );


            // --------------------------------------------------
            // ¿ES CORRECTA?
            // --------------------------------------------------

            const esNotaCorrecta =
                notaDetectada.indice ===
                notaObjetivo &&
                Math.abs(
                    notaDetectada.cents
                ) <=
                toleranciaCents;


            if (esNotaCorrecta) {

                if (
                    ultimaNotaDetectada ===
                    notaDetectada.indice
                ) {

                    lecturasConsecutivas++;

                } else {

                    ultimaNotaDetectada =
                        notaDetectada.indice;


                    lecturasConsecutivas =
                        1;

                }


                console.log(
                    "Confirmación:",
                    lecturasConsecutivas,
                    "/",
                    lecturasNecesarias
                );


                if (
                    lecturasConsecutivas >=
                    lecturasNecesarias
                ) {

                    acertar(

                        notaDetectada.frecuenciaNota,

                        notaDetectada.octava

                    );

                }

            } else {

                ultimaNotaDetectada =
                    notaDetectada.indice;


                lecturasConsecutivas =
                    0;

            }

        }

    }


    requestAnimationFrame(
        detectarNota
    );

}


// --------------------------------------------------
// ACIERTO
// --------------------------------------------------

function acertar(
    frecuenciaCorrecta,
    octava
) {

    if (procesandoRespuesta) {

        return;

    }


    procesandoRespuesta =
        true;


    escuchando =
        false;


    detenerOndas();


    const notaCorrecta =
        notas[notaObjetivo];


    console.log(
        "✅ CORRECTO:",
        notaCorrecta +
        octava
    );


    console.log(
        "🔊 Referencia:",
        frecuenciaCorrecta.toFixed(2),
        "Hz"
    );


    const pantallaExito =
        document.getElementById(
            "pantalla-exito"
        );


    pantallaExito.classList.add(
        "mostrar"
    );


    // --------------------------------------------------
    // 0.5 SEGUNDOS DE SILENCIO
    // --------------------------------------------------

    setTimeout(
        async () => {

            try {

                if (
                    audioContext.state !==
                    "running"
                ) {

                    await audioContext.resume();

                }


                reproducirTono(
                    frecuenciaCorrecta,
                    1
                );

            } catch (error) {

                console.error(
                    "Error reproduciendo tono:",
                    error
                );

            }

        },
        500
    );


    // --------------------------------------------------
    // TOTAL: 1.5 SEGUNDOS
    // --------------------------------------------------

    setTimeout(
        () => {

            pantallaExito.classList.remove(
                "mostrar"
            );


            setTimeout(
                () => {

                    procesandoRespuesta =
                        false;


                    nuevaNota();


                    escuchando =
                        true;


                    detectarNota();

                },
                150
            );

        },
        1500
    );

}


// --------------------------------------------------
// REPRODUCIR TONO DE REFERENCIA
// --------------------------------------------------

function reproducirTono(
    frecuencia,
    duracion
) {

    if (!audioContext) {

        return;

    }


    if (
        audioContext.state !==
        "running"
    ) {

        return;

    }


    const ahora =
        audioContext.currentTime;


    const master =
        audioContext.createGain();


    master.connect(
        audioContext.destination
    );


    // Volumen general.

    master.gain.setValueAtTime(
        0,
        ahora
    );


    master.gain.linearRampToValueAtTime(
        0.32,
        ahora + 0.035
    );


    master.gain.setValueAtTime(
        0.32,
        ahora +
        duracion -
        0.07
    );


    master.gain.linearRampToValueAtTime(
        0,
        ahora +
        duracion
    );


    // --------------------------------------------------
    // FUNDAMENTAL
    // --------------------------------------------------

    const fundamental =
        audioContext.createOscillator();


    const fundamentalGain =
        audioContext.createGain();


    fundamental.type =
        "sine";


    fundamental.frequency.setValueAtTime(
        frecuencia,
        ahora
    );


    fundamentalGain.gain.value =
        0.75;


    fundamental.connect(
        fundamentalGain
    );


    fundamentalGain.connect(
        master
    );


    // --------------------------------------------------
    // PRIMER ARMÓNICO
    // --------------------------------------------------

    const armonico2 =
        audioContext.createOscillator();


    const armonico2Gain =
        audioContext.createGain();


    armonico2.type =
        "sine";


    armonico2.frequency.setValueAtTime(
        frecuencia * 2,
        ahora
    );


    armonico2Gain.gain.value =
        0.15;


    armonico2.connect(
        armonico2Gain
    );


    armonico2Gain.connect(
        master
    );


    // --------------------------------------------------
    // SEGUNDO ARMÓNICO
    // --------------------------------------------------

    const armonico3 =
        audioContext.createOscillator();


    const armonico3Gain =
        audioContext.createGain();


    armonico3.type =
        "sine";


    armonico3.frequency.setValueAtTime(
        frecuencia * 3,
        ahora
    );


    armonico3Gain.gain.value =
        0.08;


    armonico3.connect(
        armonico3Gain
    );


    armonico3Gain.connect(
        master
    );


    // --------------------------------------------------
    // INICIAR
    // --------------------------------------------------

    fundamental.start(
        ahora
    );


    armonico2.start(
        ahora
    );


    armonico3.start(
        ahora
    );


    // --------------------------------------------------
    // DETENER
    // --------------------------------------------------

    fundamental.stop(
        ahora +
        duracion
    );


    armonico2.stop(
        ahora +
        duracion
    );


    armonico3.stop(
        ahora +
        duracion
    );


    console.log(
        "🔊 TONO:",
        frecuencia.toFixed(2),
        "Hz"
    );

}


// --------------------------------------------------
// RMS / VOLUMEN
// --------------------------------------------------

function calcularRMS(
    buffer
) {

    let suma =
        0;


    for (
        let i = 0;
        i < buffer.length;
        i++
    ) {

        suma +=
            buffer[i] *
            buffer[i];

    }


    return Math.sqrt(
        suma /
        buffer.length
    );

}


// --------------------------------------------------
// ONDAS VISUALES
// --------------------------------------------------

function actualizarOndas(
    volumen
) {

    if (!notaContainer) {

        return;

    }


    // Umbral para ignorar ruido muy pequeño.

    const umbral =
        0.012;


    if (
        volumen <=
        umbral
    ) {

        detenerOndas();

        return;

    }


    // Convertir volumen a intensidad.

    let intensidad =
        (
            volumen -
            umbral
        ) /
        0.10;


    intensidad =
        Math.max(
            0,
            Math.min(
                1,
                intensidad
            )
        );


    // --------------------------------------------------
    // CREAR ONDAS
    // --------------------------------------------------

    if (
        !notaContainer.querySelector(
            ".onda-voz"
        )
    ) {

        for (
            let i = 0;
            i < 3;
            i++
        ) {

            const onda =
                document.createElement(
                    "span"
                );


            onda.className =
                "onda-voz";


            onda.style.setProperty(
                "--onda-delay",
                `${i * 0.18}s`
            );


            notaContainer.appendChild(
                onda
            );

        }

    }


    const ondas =
        notaContainer.querySelectorAll(
            ".onda-voz"
        );


    // --------------------------------------------------
    // ESCALA SEGÚN VOLUMEN
    // --------------------------------------------------

    ondas.forEach(
        (
            onda,
            indice
        ) => {

            const escala =
                1 +
                (
                    intensidad *
                    (
                        0.35 +
                        indice *
                        0.18
                    )
                );


            const opacidad =
                0.65 -
                (
                    indice *
                    0.15
                );


            onda.style.transform =
                `translate(-50%, -50%) scale(${escala})`;


            onda.style.opacity =
                opacidad;

        }
    );

}


// --------------------------------------------------
// DETENER ONDAS
// --------------------------------------------------

function detenerOndas() {

    if (!notaContainer) {

        return;

    }


    const ondas =
        notaContainer.querySelectorAll(
            ".onda-voz"
        );


    ondas.forEach(
        onda => {

            onda.style.opacity =
                "0";

        }
    );

}


// --------------------------------------------------
// CONVERTIR FRECUENCIA A NOTA
// --------------------------------------------------

function frecuenciaANota(
    frecuencia
) {

    if (
        !frecuencia ||
        frecuencia <= 0
    ) {

        return null;

    }


    // A4 = 440 Hz

    const numeroNota =
        12 *
        Math.log2(
            frecuencia /
            440
        ) +
        69;


    const numeroRedondeado =
        Math.round(
            numeroNota
        );


    const indice =
        (
            (
                numeroRedondeado %
                12
            ) +
            12
        ) %
        12;


    const octava =
        Math.floor(
            numeroRedondeado /
            12
        ) -
        1;


    const frecuenciaNota =
        440 *
        Math.pow(
            2,
            (
                numeroRedondeado -
                69
            ) /
            12
        );


    const cents =
        1200 *
        Math.log2(
            frecuencia /
            frecuenciaNota
        );


    return {

        indice:
            indice,

        nombre:
            notas[indice],

        octava:
            octava,

        cents:
            cents,

        frecuencia:
            frecuencia,

        frecuenciaNota:
            frecuenciaNota

    };

}


// --------------------------------------------------
// DETECTOR DE FRECUENCIA
// --------------------------------------------------

function detectarFrecuencia(
    buffer,
    sampleRate
) {

    const SIZE =
        buffer.length;


    // --------------------------------------------------
    // RMS
    // --------------------------------------------------

    let rms =
        0;


    for (
        let i = 0;
        i < SIZE;
        i++
    ) {

        rms +=
            buffer[i] *
            buffer[i];

    }


    rms =
        Math.sqrt(
            rms /
            SIZE
        );


    // Ignorar ruido ambiental.

    if (
        rms <
        0.015
    ) {

        return null;

    }


    // --------------------------------------------------
    // AUTOCORRELACIÓN
    // --------------------------------------------------

    let mejorOffset =
        -1;


    let mejorCorrelacion =
        0;


    const offsetMinimo =
        Math.floor(
            sampleRate /
            1000
        );


    const offsetMaximo =
        Math.floor(
            sampleRate /
            80
        );


    for (
        let offset =
            offsetMinimo;

        offset <=
            offsetMaximo &&
        offset <
            SIZE / 2;

        offset++
    ) {

        let correlacion =
            0;


        let energiaA =
            0;


        let energiaB =
            0;


        for (
            let i = 0;
            i <
                SIZE -
                offset;

            i++
        ) {

            const a =
                buffer[i];


            const b =
                buffer[
                    i +
                    offset
                ];


            correlacion +=
                a *
                b;


            energiaA +=
                a *
                a;


            energiaB +=
                b *
                b;

        }


        const denominador =
            Math.sqrt(
                energiaA *
                energiaB
            );


        if (
            denominador ===
            0
        ) {

            continue;

        }


        const correlacionNormalizada =
            correlacion /
            denominador;


        if (
            correlacionNormalizada >
            mejorCorrelacion
        ) {

            mejorCorrelacion =
                correlacionNormalizada;


            mejorOffset =
                offset;

        }

    }


    // --------------------------------------------------
    // CONFIANZA
    // --------------------------------------------------

    if (
        mejorOffset === -1 ||
        mejorCorrelacion <
        confianzaMinima
    ) {

        return null;

    }


    const frecuencia =
        sampleRate /
        mejorOffset;


    // --------------------------------------------------
    // RANGO DE VOZ
    // --------------------------------------------------

    if (
        frecuencia <
        80 ||
        frecuencia >
        1000
    ) {

        return null;

    }


    return {

        frecuencia:
            frecuencia,

        confianza:
            mejorCorrelacion

    };

}