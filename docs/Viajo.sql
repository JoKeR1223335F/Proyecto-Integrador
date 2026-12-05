-- VIAJO | Anexo al Trabajo Final del Curso Integrador I (UTP)
-- Exportación del esquema público en PostgreSQL 17.11, 05/12/2026.
-- Sin filas, credenciales, roles de conexión ni tablas de Liquibase.
-- Usar exclusivamente en una base nueva; para iniciar la aplicación use Liquibase.
-- Ejemplo: psql --single-transaction -v ON_ERROR_STOP=1 -d BD_VACIA -f DDL_VIAJO.sql

--
-- PostgreSQL database dump
--

\restrict JOYVNRGRARiZ2UV5AOGcFxzXDAS63OVqagXica6pfC2c5FYN3WjjeOop10xp1oM

-- Dumped from database version 17.11 (Debian 17.11-1.pgdg13+2)
-- Dumped by pg_dump version 17.11 (Debian 17.11-1.pgdg13+2)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: public; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA IF NOT EXISTS public;


--
-- Name: fn_actualizar_solicitud_registro(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.fn_actualizar_solicitud_registro() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
DECLARE
    v_nombre_estado VARCHAR(100);
BEGIN
    NEW.fecha_ultima_actividad := CURRENT_TIMESTAMP;

    SELECT UPPER(nombre)
    INTO v_nombre_estado
    FROM estado_registro
    WHERE id_estado_registro = NEW.id_estado_registro;

    IF v_nombre_estado IN (
        'ALMACENADO',
        'BLOQUEADO_MAX_INTENTOS',
        'FALLA_TECNICA',
        'CANCELADO_INACTIVIDAD'
    ) THEN
        IF NEW.fecha_finalizacion IS NULL THEN
            NEW.fecha_finalizacion := CURRENT_TIMESTAMP;
        END IF;
    ELSE
        NEW.fecha_finalizacion := NULL;
    END IF;

    RETURN NEW;
END;
$$;


--
-- Name: fn_actualizar_timestamp(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.fn_actualizar_timestamp() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    NEW.actualizado_en := CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$;


--
-- Name: fn_aplicar_moderacion(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.fn_aplicar_moderacion() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.id_estado_moderacion = OLD.id_estado_moderacion THEN
    RETURN NEW;
  END IF;
  IF NEW.tipo_objeto = 'COMENTARIO' THEN
    UPDATE comentario SET estado_moderacion = NEW.id_estado_moderacion
    WHERE id_comentario = NEW.id_objeto;
  ELSIF NEW.tipo_objeto = 'PUBLICACION' THEN
    UPDATE publicacion SET estado_moderacion = NEW.id_estado_moderacion,
      publicada_en = CASE WHEN EXISTS (
        SELECT 1 FROM estado_moderacion
        WHERE id_estado = NEW.id_estado_moderacion AND nombre_estado = 'APROBADO'
      ) THEN COALESCE(publicada_en, CURRENT_TIMESTAMP) ELSE publicada_en END
    WHERE id_publicacion = NEW.id_objeto;
  ELSE
    RETURN NEW;
  END IF;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'El contenido de la moderación no existe' USING ERRCODE = '23503';
  END IF;
  RETURN NEW;
END;
$$;


--
-- Name: fn_gestionar_preferencia_visitante(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.fn_gestionar_preferencia_visitante() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        INSERT INTO preferencia_visitante (
            id_visitante,
            id_tipo_turismo,
            fecha_inicio,
            activa
        )
        VALUES (
            NEW.id_visitante,
            NEW.id_tipo_turismo,
            CURRENT_TIMESTAMP,
            TRUE
        );

        RETURN NEW;
    END IF;

    IF TG_OP = 'UPDATE'
       AND NEW.id_tipo_turismo IS DISTINCT FROM OLD.id_tipo_turismo
    THEN
        UPDATE preferencia_visitante
        SET activa = FALSE,
            fecha_fin = CURRENT_TIMESTAMP
        WHERE id_visitante = NEW.id_visitante
          AND activa = TRUE;

        INSERT INTO preferencia_visitante (
            id_visitante,
            id_tipo_turismo,
            fecha_inicio,
            activa
        )
        VALUES (
            NEW.id_visitante,
            NEW.id_tipo_turismo,
            CURRENT_TIMESTAMP,
            TRUE
        );
    END IF;

    RETURN NEW;
END;
$$;


--
-- Name: fn_notificar_moderacion(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.fn_notificar_moderacion() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
DECLARE
  estado VARCHAR(20);
  asunto TEXT;
  etiqueta TEXT;
BEGIN
  SELECT nombre_estado INTO estado FROM estado_moderacion WHERE id_estado = NEW.estado_moderacion;
  IF estado NOT IN ('APROBADO', 'RECHAZADO') THEN
    RETURN NEW;
  END IF;
  IF TG_TABLE_NAME = 'comentario' THEN
    SELECT titulo INTO asunto FROM publicacion WHERE id_publicacion = NEW.id_publicacion;
    etiqueta := 'comentario en «' || asunto || '»';
  ELSE
    etiqueta := 'publicación «' || NEW.titulo || '»';
  END IF;
  INSERT INTO notificacion (id_visitante, titulo, mensaje, tipo)
  VALUES (NEW.id_visitante, 'Resultado de moderación',
      format('Resultado para tu %s: %s.', etiqueta, lower(estado)), 'MODERACION');
  RETURN NEW;
END;
$$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: administrador; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.administrador (
    id_administrador bigint NOT NULL,
    id_rol integer NOT NULL,
    usuario character varying(50) NOT NULL,
    correo character varying(120) NOT NULL,
    contrasena_hash character varying(255) NOT NULL,
    nombre_completo character varying(100) NOT NULL,
    estado character varying(20) DEFAULT 'ACTIVO'::character varying NOT NULL,
    intentos_fallidos integer DEFAULT 0 NOT NULL,
    ultimo_acceso timestamp without time zone,
    creado_en timestamp without time zone DEFAULT now() NOT NULL,
    actualizado_en timestamp without time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_administrador_correo_formato CHECK (((correo)::text ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'::text)),
    CONSTRAINT chk_administrador_estado CHECK (((estado)::text = ANY ((ARRAY['ACTIVO'::character varying, 'INACTIVO'::character varying, 'BLOQUEADO'::character varying])::text[]))),
    CONSTRAINT chk_administrador_intentos CHECK ((intentos_fallidos >= 0))
);


--
-- Name: administrador_id_administrador_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.administrador ALTER COLUMN id_administrador ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.administrador_id_administrador_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: bitacora_proceso; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.bitacora_proceso (
    id_bitacora bigint NOT NULL,
    id_solicitud_registro bigint,
    id_usuario bigint,
    proceso character varying(100) NOT NULL,
    evento character varying(100) NOT NULL,
    nivel character varying(20) DEFAULT 'INFO'::character varying NOT NULL,
    descripcion text,
    metadatos jsonb,
    creado_en timestamp without time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_bitacora_proceso_nivel CHECK (((nivel)::text = ANY ((ARRAY['DEBUG'::character varying, 'INFO'::character varying, 'WARN'::character varying, 'ERROR'::character varying, 'FATAL'::character varying])::text[])))
);


--
-- Name: bitacora_proceso_id_bitacora_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.bitacora_proceso ALTER COLUMN id_bitacora ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.bitacora_proceso_id_bitacora_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: campo_formulario; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.campo_formulario (
    codigo character varying(30) NOT NULL,
    etiqueta character varying(60) NOT NULL
);


--
-- Name: categoria_destino; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.categoria_destino (
    codigo character varying(20) NOT NULL,
    descripcion character varying(80) NOT NULL
);


--
-- Name: comentario; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.comentario (
    id_comentario bigint NOT NULL,
    id_publicacion bigint NOT NULL,
    id_visitante bigint NOT NULL,
    contenido text NOT NULL,
    estado_moderacion integer DEFAULT 1 NOT NULL,
    creado_en timestamp without time zone DEFAULT now() NOT NULL,
    actualizado_en timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: comentario_id_comentario_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.comentario ALTER COLUMN id_comentario ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.comentario_id_comentario_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: confirmacion_registro; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.confirmacion_registro (
    id_confirmacion bigint NOT NULL,
    id_solicitud_registro bigint NOT NULL,
    token_hash character varying(255) NOT NULL,
    enviada_en timestamp without time zone DEFAULT now() NOT NULL,
    expira_en timestamp without time zone NOT NULL,
    confirmada_en timestamp without time zone,
    estado character varying(20) DEFAULT 'PENDIENTE'::character varying NOT NULL,
    CONSTRAINT chk_confirmacion_registro_estado CHECK (((estado)::text = ANY ((ARRAY['PENDIENTE'::character varying, 'CONFIRMADA'::character varying, 'EXPIRADA'::character varying, 'CANCELADA'::character varying])::text[]))),
    CONSTRAINT chk_confirmacion_registro_fechas CHECK (((expira_en > enviada_en) AND ((confirmada_en IS NULL) OR (confirmada_en >= enviada_en))))
);


--
-- Name: confirmacion_registro_id_confirmacion_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.confirmacion_registro ALTER COLUMN id_confirmacion ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.confirmacion_registro_id_confirmacion_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: destino; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.destino (
    id_destino bigint NOT NULL,
    id_categoria_destino character varying(20) NOT NULL,
    id_visitante bigint NOT NULL,
    nombre character varying(180) NOT NULL,
    descripcion text NOT NULL,
    ubicacion character varying(250) NOT NULL,
    distrito character varying(100),
    provincia character varying(100) DEFAULT 'Ica'::character varying,
    departamento character varying(100) DEFAULT 'Ica'::character varying,
    latitud numeric(10,7),
    longitud numeric(10,7),
    estado character varying(20) DEFAULT 'BORRADOR'::character varying NOT NULL,
    creado_en timestamp without time zone DEFAULT now() NOT NULL,
    actualizado_en timestamp without time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_destino_estado CHECK (((estado)::text = ANY ((ARRAY['BORRADOR'::character varying, 'PENDIENTE'::character varying, 'PUBLICADO'::character varying, 'RECHAZADO'::character varying, 'ARCHIVADO'::character varying])::text[]))),
    CONSTRAINT chk_destino_latitud CHECK (((latitud IS NULL) OR ((latitud >= ('-90'::integer)::numeric) AND (latitud <= (90)::numeric)))),
    CONSTRAINT chk_destino_longitud CHECK (((longitud IS NULL) OR ((longitud >= ('-180'::integer)::numeric) AND (longitud <= (180)::numeric))))
);


--
-- Name: destino_id_destino_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.destino ALTER COLUMN id_destino ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.destino_id_destino_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: destino_imagen; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.destino_imagen (
    id_destino_imagen bigint NOT NULL,
    id_destino bigint NOT NULL,
    url_imagen character varying(1000) NOT NULL,
    texto_alternativo character varying(250),
    es_principal boolean DEFAULT false NOT NULL,
    orden integer DEFAULT 0 NOT NULL,
    creado_en timestamp without time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_destino_imagen_orden CHECK ((orden >= 0))
);


--
-- Name: destino_imagen_id_destino_imagen_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.destino_imagen ALTER COLUMN id_destino_imagen ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.destino_imagen_id_destino_imagen_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: error_validacion; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.error_validacion (
    id_error_validacion bigint NOT NULL,
    id_solicitud_registro bigint NOT NULL,
    id_campo_formulario character varying(30),
    id_regla_validacion character varying(30),
    codigo_error character varying(80) NOT NULL,
    mensaje text NOT NULL,
    valor_recibido text,
    creado_en timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: error_validacion_id_error_validacion_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.error_validacion ALTER COLUMN id_error_validacion ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.error_validacion_id_error_validacion_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: estado_moderacion; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.estado_moderacion (
    id_estado integer NOT NULL,
    nombre_estado character varying(20) NOT NULL,
    descripcion character varying(150)
);


--
-- Name: estado_moderacion_id_estado_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.estado_moderacion ALTER COLUMN id_estado ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.estado_moderacion_id_estado_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: estado_registro; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.estado_registro (
    codigo character varying(30) NOT NULL,
    significado character varying(255) NOT NULL,
    accion character varying(255) NOT NULL,
    es_final boolean DEFAULT false NOT NULL
);


--
-- Name: incidente_tecnico; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.incidente_tecnico (
    id_incidente bigint NOT NULL,
    id_solicitud_registro bigint,
    codigo character varying(100) NOT NULL,
    mensaje text NOT NULL,
    detalle_tecnico text,
    resuelto boolean DEFAULT false NOT NULL,
    ocurrido_en timestamp without time zone DEFAULT now() NOT NULL,
    resuelto_en timestamp without time zone,
    CONSTRAINT chk_incidente_tecnico_fechas CHECK (((resuelto_en IS NULL) OR (resuelto_en >= ocurrido_en)))
);


--
-- Name: incidente_tecnico_id_incidente_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.incidente_tecnico ALTER COLUMN id_incidente ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.incidente_tecnico_id_incidente_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: moderacion; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.moderacion (
    id_moderacion bigint NOT NULL,
    id_administrador bigint NOT NULL,
    id_estado_moderacion integer NOT NULL,
    id_motivo_rechazo integer,
    tipo_objeto character varying(30) NOT NULL,
    id_objeto bigint NOT NULL,
    observaciones text,
    moderado_en timestamp without time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_moderacion_tipo_objeto CHECK (((tipo_objeto)::text = ANY ((ARRAY['DESTINO'::character varying, 'PUBLICACION'::character varying, 'COMENTARIO'::character varying])::text[])))
);


--
-- Name: moderacion_id_moderacion_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.moderacion ALTER COLUMN id_moderacion ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.moderacion_id_moderacion_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: motivo_rechazo; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.motivo_rechazo (
    id_motivo integer NOT NULL,
    nombre_motivo character varying(50) NOT NULL,
    descripcion character varying(150),
    gravedad smallint DEFAULT 1 NOT NULL,
    CONSTRAINT chk_motivo_rechazo_gravedad CHECK (((gravedad >= 1) AND (gravedad <= 3)))
);


--
-- Name: motivo_rechazo_id_motivo_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.motivo_rechazo ALTER COLUMN id_motivo ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.motivo_rechazo_id_motivo_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: notificacion; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notificacion (
    id_notificacion bigint NOT NULL,
    id_visitante bigint,
    id_administrador bigint,
    titulo character varying(180) NOT NULL,
    mensaje text NOT NULL,
    tipo character varying(40) NOT NULL,
    leida boolean DEFAULT false NOT NULL,
    creado_en timestamp without time zone DEFAULT now() NOT NULL,
    leida_en timestamp without time zone,
    CONSTRAINT chk_notificacion_destinatario CHECK (((id_visitante IS NOT NULL) OR (id_administrador IS NOT NULL)))
);


--
-- Name: notificacion_id_notificacion_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.notificacion ALTER COLUMN id_notificacion ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.notificacion_id_notificacion_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: preferencia_visitante; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.preferencia_visitante (
    id_preferencia bigint NOT NULL,
    id_visitante bigint NOT NULL,
    id_tipo_turismo character varying(20) NOT NULL,
    fecha_inicio timestamp without time zone DEFAULT now() NOT NULL,
    fecha_fin timestamp without time zone,
    activa boolean DEFAULT true NOT NULL,
    CONSTRAINT chk_preferencia_fechas CHECK (((fecha_fin IS NULL) OR (fecha_fin >= fecha_inicio)))
);


--
-- Name: TABLE preferencia_visitante; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.preferencia_visitante IS 'Historial de tipos de turismo elegidos por cada visitante';


--
-- Name: preferencia_visitante_id_preferencia_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.preferencia_visitante ALTER COLUMN id_preferencia ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.preferencia_visitante_id_preferencia_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: publicacion; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.publicacion (
    id_publicacion bigint NOT NULL,
    id_destino bigint NOT NULL,
    id_visitante bigint NOT NULL,
    titulo character varying(200) NOT NULL,
    contenido text NOT NULL,
    estado_moderacion integer DEFAULT 1 NOT NULL,
    publicada_en timestamp without time zone,
    creado_en timestamp without time zone DEFAULT now() NOT NULL,
    actualizado_en timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: publicacion_id_publicacion_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.publicacion ALTER COLUMN id_publicacion ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.publicacion_id_publicacion_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: regla_validacion; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.regla_validacion (
    campo character varying(30) NOT NULL,
    regla character varying(255) NOT NULL,
    mensaje character varying(120) NOT NULL
);


--
-- Name: reporte_comentario; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.reporte_comentario (
    id_reporte bigint NOT NULL,
    id_comentario bigint NOT NULL,
    id_visitante bigint NOT NULL,
    id_motivo_rechazo integer NOT NULL,
    detalle text,
    estado character varying(20) DEFAULT 'PENDIENTE'::character varying NOT NULL,
    creado_en timestamp without time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_reporte_comentario_estado CHECK (((estado)::text = ANY ((ARRAY['PENDIENTE'::character varying, 'REVISADO'::character varying, 'DESCARTADO'::character varying])::text[])))
);


--
-- Name: reporte_comentario_id_reporte_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.reporte_comentario ALTER COLUMN id_reporte ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.reporte_comentario_id_reporte_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: rol; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.rol (
    id_rol integer NOT NULL,
    nombre_rol character varying(30) NOT NULL,
    descripcion character varying(150)
);


--
-- Name: rol_id_rol_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.rol ALTER COLUMN id_rol ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.rol_id_rol_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: rol_proceso; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.rol_proceso (
    codigo character varying(20) NOT NULL,
    tipo character varying(30) NOT NULL,
    responsabilidad character varying(400) NOT NULL
);


--
-- Name: solicitud_operacion; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.solicitud_operacion (
    id_solicitud_operacion bigint NOT NULL,
    id_destino bigint NOT NULL,
    id_administrador bigint,
    tipo_operacion character varying(30) NOT NULL,
    estado character varying(20) DEFAULT 'PENDIENTE'::character varying NOT NULL,
    motivo text,
    observaciones text,
    solicitada_en timestamp without time zone DEFAULT now() NOT NULL,
    resuelta_en timestamp without time zone,
    CONSTRAINT chk_solicitud_operacion_estado CHECK (((estado)::text = ANY ((ARRAY['PENDIENTE'::character varying, 'APROBADA'::character varying, 'RECHAZADA'::character varying, 'CANCELADA'::character varying])::text[]))),
    CONSTRAINT chk_solicitud_operacion_fechas CHECK (((resuelta_en IS NULL) OR (resuelta_en >= solicitada_en))),
    CONSTRAINT chk_solicitud_operacion_tipo CHECK (((tipo_operacion)::text = ANY ((ARRAY['PUBLICAR'::character varying, 'EDITAR'::character varying, 'RETIRAR'::character varying, 'ELIMINAR'::character varying])::text[])))
);


--
-- Name: solicitud_operacion_id_solicitud_operacion_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.solicitud_operacion ALTER COLUMN id_solicitud_operacion ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.solicitud_operacion_id_solicitud_operacion_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: solicitud_registro; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.solicitud_registro (
    id_solicitud_registro bigint NOT NULL,
    id_usuario bigint,
    id_estado_registro character varying(30) NOT NULL,
    correo character varying(254) NOT NULL,
    datos_enviados jsonb,
    intentos integer DEFAULT 0 NOT NULL,
    fecha_creacion timestamp without time zone DEFAULT now() NOT NULL,
    fecha_ultima_actividad timestamp without time zone DEFAULT now() NOT NULL,
    fecha_finalizacion timestamp without time zone,
    token_confirmacion_hash character varying(255),
    expira_en timestamp without time zone,
    observaciones text,
    CONSTRAINT chk_solicitud_registro_intentos CHECK ((intentos >= 0))
);


--
-- Name: solicitud_registro_id_solicitud_registro_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.solicitud_registro ALTER COLUMN id_solicitud_registro ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.solicitud_registro_id_solicitud_registro_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: tipo_turismo; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.tipo_turismo (
    codigo character varying(20) NOT NULL,
    descripcion character varying(80) NOT NULL,
    orden smallint DEFAULT 0 NOT NULL,
    activo boolean DEFAULT true NOT NULL,
    CONSTRAINT chk_tipo_turismo_codigo CHECK (((codigo)::text = lower((codigo)::text)))
);


--
-- Name: usuario; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.usuario (
    id_usuario bigint NOT NULL,
    id_rol integer NOT NULL,
    nombres character varying(60) NOT NULL,
    apellidos character varying(60) NOT NULL,
    correo character varying(100) NOT NULL,
    usuario character varying(40) NOT NULL,
    contrasena_hash character varying(255) NOT NULL,
    estado character varying(1) DEFAULT 'A'::character varying NOT NULL,
    fecha_registro timestamp without time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_usuario_correo_formato CHECK (((correo)::text ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'::text)),
    CONSTRAINT chk_usuario_estado CHECK (((estado)::text = ANY ((ARRAY['A'::character varying, 'I'::character varying, 'B'::character varying])::text[])))
);


--
-- Name: usuario_id_usuario_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.usuario ALTER COLUMN id_usuario ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.usuario_id_usuario_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: visitante; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.visitante (
    id_visitante bigint NOT NULL,
    id_usuario bigint NOT NULL,
    id_tipo_turismo character varying(20) NOT NULL,
    telefono character varying(20),
    pais_residencia character varying(100),
    fecha_nacimiento date,
    creado_en timestamp without time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_visitante_fecha_nacimiento CHECK (((fecha_nacimiento IS NULL) OR (fecha_nacimiento <= CURRENT_DATE)))
);


--
-- Name: TABLE visitante; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.visitante IS 'Perfil de visitante y tipo de turismo preferido actualmente';


--
-- Name: visitante_id_visitante_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.visitante ALTER COLUMN id_visitante ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.visitante_id_visitante_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: vw_comentarios_publicados; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.vw_comentarios_publicados AS
 SELECT c.id_comentario,
    c.id_publicacion,
    p.titulo AS titulo_publicacion,
    c.id_visitante,
    c.contenido,
    c.creado_en,
    c.actualizado_en,
    c.estado_moderacion
   FROM ((((public.comentario c
     JOIN public.publicacion p ON ((p.id_publicacion = c.id_publicacion)))
     JOIN public.destino d ON ((d.id_destino = p.id_destino)))
     JOIN public.estado_moderacion ec ON ((ec.id_estado = c.estado_moderacion)))
     JOIN public.estado_moderacion ep ON ((ep.id_estado = p.estado_moderacion)))
  WHERE (((d.estado)::text = 'PUBLICADO'::text) AND ((ec.nombre_estado)::text = ANY ((ARRAY['PENDIENTE'::character varying, 'APROBADO'::character varying])::text[])) AND ((ep.nombre_estado)::text = ANY ((ARRAY['PENDIENTE'::character varying, 'APROBADO'::character varying])::text[])));


--
-- Name: vw_destinos_publicados; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.vw_destinos_publicados AS
 SELECT d.id_destino,
    d.nombre,
    d.descripcion,
    d.ubicacion,
    d.distrito,
    d.provincia,
    d.departamento,
    d.latitud,
    d.longitud,
    d.id_categoria_destino,
    cd.descripcion AS categoria,
    d.id_visitante,
    d.creado_en,
    d.actualizado_en
   FROM (public.destino d
     JOIN public.categoria_destino cd ON (((cd.codigo)::text = (d.id_categoria_destino)::text)))
  WHERE ((d.estado)::text = 'PUBLICADO'::text);


--
-- Name: vw_solicitudes_por_corregir; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.vw_solicitudes_por_corregir AS
 SELECT sr.id_solicitud_registro,
    sr.id_usuario,
    sr.correo,
    sr.id_estado_registro,
    er.significado AS estado_registro,
    sr.intentos,
    sr.fecha_creacion,
    sr.fecha_ultima_actividad,
    count(ev.id_error_validacion) AS total_errores
   FROM ((public.solicitud_registro sr
     JOIN public.estado_registro er ON (((er.codigo)::text = (sr.id_estado_registro)::text)))
     LEFT JOIN public.error_validacion ev ON ((ev.id_solicitud_registro = sr.id_solicitud_registro)))
  WHERE (upper((er.codigo)::text) = ANY (ARRAY['PENDIENTE_CORRECCION'::text, 'REQUIERE_CORRECCION'::text, 'OBSERVADO'::text]))
  GROUP BY sr.id_solicitud_registro, sr.id_usuario, sr.correo, sr.id_estado_registro, er.significado, sr.intentos, sr.fecha_creacion, sr.fecha_ultima_actividad;


--
-- Name: administrador pk_administrador; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.administrador
    ADD CONSTRAINT pk_administrador PRIMARY KEY (id_administrador);


--
-- Name: bitacora_proceso pk_bitacora_proceso; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bitacora_proceso
    ADD CONSTRAINT pk_bitacora_proceso PRIMARY KEY (id_bitacora);


--
-- Name: campo_formulario pk_campo_formulario; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.campo_formulario
    ADD CONSTRAINT pk_campo_formulario PRIMARY KEY (codigo);


--
-- Name: categoria_destino pk_categoria_destino; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.categoria_destino
    ADD CONSTRAINT pk_categoria_destino PRIMARY KEY (codigo);


--
-- Name: comentario pk_comentario; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.comentario
    ADD CONSTRAINT pk_comentario PRIMARY KEY (id_comentario);


--
-- Name: confirmacion_registro pk_confirmacion_registro; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.confirmacion_registro
    ADD CONSTRAINT pk_confirmacion_registro PRIMARY KEY (id_confirmacion);


--
-- Name: destino pk_destino; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.destino
    ADD CONSTRAINT pk_destino PRIMARY KEY (id_destino);


--
-- Name: destino_imagen pk_destino_imagen; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.destino_imagen
    ADD CONSTRAINT pk_destino_imagen PRIMARY KEY (id_destino_imagen);


--
-- Name: error_validacion pk_error_validacion; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.error_validacion
    ADD CONSTRAINT pk_error_validacion PRIMARY KEY (id_error_validacion);


--
-- Name: estado_moderacion pk_estado_moderacion; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.estado_moderacion
    ADD CONSTRAINT pk_estado_moderacion PRIMARY KEY (id_estado);


--
-- Name: estado_registro pk_estado_registro; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.estado_registro
    ADD CONSTRAINT pk_estado_registro PRIMARY KEY (codigo);


--
-- Name: incidente_tecnico pk_incidente_tecnico; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.incidente_tecnico
    ADD CONSTRAINT pk_incidente_tecnico PRIMARY KEY (id_incidente);


--
-- Name: moderacion pk_moderacion; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.moderacion
    ADD CONSTRAINT pk_moderacion PRIMARY KEY (id_moderacion);


--
-- Name: motivo_rechazo pk_motivo_rechazo; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.motivo_rechazo
    ADD CONSTRAINT pk_motivo_rechazo PRIMARY KEY (id_motivo);


--
-- Name: notificacion pk_notificacion; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notificacion
    ADD CONSTRAINT pk_notificacion PRIMARY KEY (id_notificacion);


--
-- Name: preferencia_visitante pk_preferencia_visitante; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.preferencia_visitante
    ADD CONSTRAINT pk_preferencia_visitante PRIMARY KEY (id_preferencia);


--
-- Name: publicacion pk_publicacion; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.publicacion
    ADD CONSTRAINT pk_publicacion PRIMARY KEY (id_publicacion);


--
-- Name: regla_validacion pk_regla_validacion; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.regla_validacion
    ADD CONSTRAINT pk_regla_validacion PRIMARY KEY (campo);


--
-- Name: reporte_comentario pk_reporte_comentario; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reporte_comentario
    ADD CONSTRAINT pk_reporte_comentario PRIMARY KEY (id_reporte);


--
-- Name: rol pk_rol; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rol
    ADD CONSTRAINT pk_rol PRIMARY KEY (id_rol);


--
-- Name: rol_proceso pk_rol_proceso; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rol_proceso
    ADD CONSTRAINT pk_rol_proceso PRIMARY KEY (codigo);


--
-- Name: solicitud_operacion pk_solicitud_operacion; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.solicitud_operacion
    ADD CONSTRAINT pk_solicitud_operacion PRIMARY KEY (id_solicitud_operacion);


--
-- Name: solicitud_registro pk_solicitud_registro; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.solicitud_registro
    ADD CONSTRAINT pk_solicitud_registro PRIMARY KEY (id_solicitud_registro);


--
-- Name: tipo_turismo pk_tipo_turismo; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tipo_turismo
    ADD CONSTRAINT pk_tipo_turismo PRIMARY KEY (codigo);


--
-- Name: usuario pk_usuario; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuario
    ADD CONSTRAINT pk_usuario PRIMARY KEY (id_usuario);


--
-- Name: visitante pk_visitante; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.visitante
    ADD CONSTRAINT pk_visitante PRIMARY KEY (id_visitante);


--
-- Name: administrador uq_administrador_correo; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.administrador
    ADD CONSTRAINT uq_administrador_correo UNIQUE (correo);


--
-- Name: administrador uq_administrador_usuario; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.administrador
    ADD CONSTRAINT uq_administrador_usuario UNIQUE (usuario);


--
-- Name: confirmacion_registro uq_confirmacion_registro_token; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.confirmacion_registro
    ADD CONSTRAINT uq_confirmacion_registro_token UNIQUE (token_hash);


--
-- Name: estado_moderacion uq_estado_moderacion_nombre; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.estado_moderacion
    ADD CONSTRAINT uq_estado_moderacion_nombre UNIQUE (nombre_estado);


--
-- Name: motivo_rechazo uq_motivo_rechazo_nombre; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.motivo_rechazo
    ADD CONSTRAINT uq_motivo_rechazo_nombre UNIQUE (nombre_motivo);


--
-- Name: rol uq_rol_nombre; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rol
    ADD CONSTRAINT uq_rol_nombre UNIQUE (nombre_rol);


--
-- Name: usuario uq_usuario_correo; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuario
    ADD CONSTRAINT uq_usuario_correo UNIQUE (correo);


--
-- Name: usuario uq_usuario_cuenta; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuario
    ADD CONSTRAINT uq_usuario_cuenta UNIQUE (usuario);


--
-- Name: visitante uq_visitante_usuario; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.visitante
    ADD CONSTRAINT uq_visitante_usuario UNIQUE (id_usuario);


--
-- Name: idx_administrador_correo; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX idx_administrador_correo ON public.administrador USING btree (correo);


--
-- Name: idx_administrador_rol; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_administrador_rol ON public.administrador USING btree (id_rol);


--
-- Name: idx_bitacora_proceso_nivel_fecha; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_bitacora_proceso_nivel_fecha ON public.bitacora_proceso USING btree (nivel, creado_en);


--
-- Name: idx_bitacora_proceso_solicitud_fecha; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_bitacora_proceso_solicitud_fecha ON public.bitacora_proceso USING btree (id_solicitud_registro, creado_en);


--
-- Name: idx_comentario_estado_fecha; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_comentario_estado_fecha ON public.comentario USING btree (estado_moderacion, creado_en);


--
-- Name: idx_comentario_publicacion_fecha; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_comentario_publicacion_fecha ON public.comentario USING btree (id_publicacion, creado_en);


--
-- Name: idx_comentario_visitante; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_comentario_visitante ON public.comentario USING btree (id_visitante);


--
-- Name: idx_confirmacion_registro_estado_expira; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_confirmacion_registro_estado_expira ON public.confirmacion_registro USING btree (estado, expira_en);


--
-- Name: idx_confirmacion_registro_solicitud; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_confirmacion_registro_solicitud ON public.confirmacion_registro USING btree (id_solicitud_registro);


--
-- Name: idx_destino_categoria; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_destino_categoria ON public.destino USING btree (id_categoria_destino);


--
-- Name: idx_destino_estado_fecha; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_destino_estado_fecha ON public.destino USING btree (estado, creado_en);


--
-- Name: idx_destino_imagen_destino; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_destino_imagen_destino ON public.destino_imagen USING btree (id_destino);


--
-- Name: idx_destino_ubicacion; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_destino_ubicacion ON public.destino USING btree (departamento, provincia, distrito);


--
-- Name: idx_destino_visitante; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_destino_visitante ON public.destino USING btree (id_visitante);


--
-- Name: idx_error_validacion_solicitud; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_error_validacion_solicitud ON public.error_validacion USING btree (id_solicitud_registro);


--
-- Name: idx_incidente_tecnico_resuelto_fecha; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_incidente_tecnico_resuelto_fecha ON public.incidente_tecnico USING btree (resuelto, ocurrido_en);


--
-- Name: idx_moderacion_administrador_fecha; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_moderacion_administrador_fecha ON public.moderacion USING btree (id_administrador, moderado_en);


--
-- Name: idx_moderacion_objeto; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_moderacion_objeto ON public.moderacion USING btree (tipo_objeto, id_objeto);


--
-- Name: idx_notificacion_administrador_leida; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_notificacion_administrador_leida ON public.notificacion USING btree (id_administrador, leida, creado_en);


--
-- Name: idx_notificacion_visitante_leida; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_notificacion_visitante_leida ON public.notificacion USING btree (id_visitante, leida, creado_en);


--
-- Name: idx_preferencia_visitante_tipo; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_preferencia_visitante_tipo ON public.preferencia_visitante USING btree (id_tipo_turismo);


--
-- Name: idx_publicacion_destino; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_publicacion_destino ON public.publicacion USING btree (id_destino);


--
-- Name: idx_publicacion_estado_fecha; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_publicacion_estado_fecha ON public.publicacion USING btree (estado_moderacion, creado_en);


--
-- Name: idx_publicacion_visitante; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_publicacion_visitante ON public.publicacion USING btree (id_visitante);


--
-- Name: idx_reporte_comentario_estado_fecha; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_reporte_comentario_estado_fecha ON public.reporte_comentario USING btree (estado, creado_en);


--
-- Name: idx_reporte_comentario_visitante; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_reporte_comentario_visitante ON public.reporte_comentario USING btree (id_visitante);


--
-- Name: idx_solicitud_operacion_administrador; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_solicitud_operacion_administrador ON public.solicitud_operacion USING btree (id_administrador);


--
-- Name: idx_solicitud_operacion_estado_fecha; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_solicitud_operacion_estado_fecha ON public.solicitud_operacion USING btree (estado, solicitada_en);


--
-- Name: idx_solicitud_registro_correo; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_solicitud_registro_correo ON public.solicitud_registro USING btree (correo);


--
-- Name: idx_solicitud_registro_estado_fecha; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_solicitud_registro_estado_fecha ON public.solicitud_registro USING btree (id_estado_registro, fecha_creacion);


--
-- Name: idx_usuario_correo; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX idx_usuario_correo ON public.usuario USING btree (correo);


--
-- Name: idx_usuario_estado; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_usuario_estado ON public.usuario USING btree (estado);


--
-- Name: idx_visitante_tipo_turismo; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_visitante_tipo_turismo ON public.visitante USING btree (id_tipo_turismo);


--
-- Name: uq_destino_imagen_principal; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_destino_imagen_principal ON public.destino_imagen USING btree (id_destino) WHERE (es_principal = true);


--
-- Name: uq_preferencia_visitante_activa; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_preferencia_visitante_activa ON public.preferencia_visitante USING btree (id_visitante) WHERE (activa = true);


--
-- Name: administrador trg_administrador_actualizado_en; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_administrador_actualizado_en BEFORE UPDATE ON public.administrador FOR EACH ROW EXECUTE FUNCTION public.fn_actualizar_timestamp();


--
-- Name: comentario trg_comentario_actualizado_en; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_comentario_actualizado_en BEFORE UPDATE ON public.comentario FOR EACH ROW EXECUTE FUNCTION public.fn_actualizar_timestamp();


--
-- Name: comentario trg_comentario_notificar_moderacion; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_comentario_notificar_moderacion AFTER UPDATE OF estado_moderacion ON public.comentario FOR EACH ROW WHEN ((old.estado_moderacion IS DISTINCT FROM new.estado_moderacion)) EXECUTE FUNCTION public.fn_notificar_moderacion();


--
-- Name: destino trg_destino_actualizado_en; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_destino_actualizado_en BEFORE UPDATE ON public.destino FOR EACH ROW EXECUTE FUNCTION public.fn_actualizar_timestamp();


--
-- Name: moderacion trg_moderacion_aplicar_decision; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_moderacion_aplicar_decision AFTER INSERT OR UPDATE OF id_estado_moderacion ON public.moderacion FOR EACH ROW EXECUTE FUNCTION public.fn_aplicar_moderacion();


--
-- Name: publicacion trg_publicacion_actualizado_en; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_publicacion_actualizado_en BEFORE UPDATE ON public.publicacion FOR EACH ROW EXECUTE FUNCTION public.fn_actualizar_timestamp();


--
-- Name: publicacion trg_publicacion_notificar_moderacion; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_publicacion_notificar_moderacion AFTER UPDATE OF estado_moderacion ON public.publicacion FOR EACH ROW WHEN ((old.estado_moderacion IS DISTINCT FROM new.estado_moderacion)) EXECUTE FUNCTION public.fn_notificar_moderacion();


--
-- Name: solicitud_registro trg_solicitud_registro_actividad; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_solicitud_registro_actividad BEFORE UPDATE ON public.solicitud_registro FOR EACH ROW EXECUTE FUNCTION public.fn_actualizar_solicitud_registro();


--
-- Name: visitante trg_visitante_preferencia_insert; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_visitante_preferencia_insert AFTER INSERT ON public.visitante FOR EACH ROW EXECUTE FUNCTION public.fn_gestionar_preferencia_visitante();


--
-- Name: visitante trg_visitante_preferencia_update; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_visitante_preferencia_update AFTER UPDATE OF id_tipo_turismo ON public.visitante FOR EACH ROW EXECUTE FUNCTION public.fn_gestionar_preferencia_visitante();


--
-- Name: administrador fk_administrador_rol; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.administrador
    ADD CONSTRAINT fk_administrador_rol FOREIGN KEY (id_rol) REFERENCES public.rol(id_rol) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: bitacora_proceso fk_bitacora_proceso_solicitud; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bitacora_proceso
    ADD CONSTRAINT fk_bitacora_proceso_solicitud FOREIGN KEY (id_solicitud_registro) REFERENCES public.solicitud_registro(id_solicitud_registro) ON DELETE SET NULL;


--
-- Name: bitacora_proceso fk_bitacora_proceso_usuario; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bitacora_proceso
    ADD CONSTRAINT fk_bitacora_proceso_usuario FOREIGN KEY (id_usuario) REFERENCES public.usuario(id_usuario) ON DELETE SET NULL;


--
-- Name: comentario fk_comentario_estado_moderacion; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.comentario
    ADD CONSTRAINT fk_comentario_estado_moderacion FOREIGN KEY (estado_moderacion) REFERENCES public.estado_moderacion(id_estado) ON DELETE RESTRICT;


--
-- Name: comentario fk_comentario_publicacion; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.comentario
    ADD CONSTRAINT fk_comentario_publicacion FOREIGN KEY (id_publicacion) REFERENCES public.publicacion(id_publicacion) ON DELETE CASCADE;


--
-- Name: comentario fk_comentario_visitante; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.comentario
    ADD CONSTRAINT fk_comentario_visitante FOREIGN KEY (id_visitante) REFERENCES public.visitante(id_visitante) ON DELETE RESTRICT;


--
-- Name: confirmacion_registro fk_confirmacion_registro_solicitud; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.confirmacion_registro
    ADD CONSTRAINT fk_confirmacion_registro_solicitud FOREIGN KEY (id_solicitud_registro) REFERENCES public.solicitud_registro(id_solicitud_registro) ON DELETE CASCADE;


--
-- Name: destino fk_destino_categoria; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.destino
    ADD CONSTRAINT fk_destino_categoria FOREIGN KEY (id_categoria_destino) REFERENCES public.categoria_destino(codigo) ON DELETE RESTRICT;


--
-- Name: destino_imagen fk_destino_imagen_destino; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.destino_imagen
    ADD CONSTRAINT fk_destino_imagen_destino FOREIGN KEY (id_destino) REFERENCES public.destino(id_destino) ON DELETE CASCADE;


--
-- Name: destino fk_destino_visitante; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.destino
    ADD CONSTRAINT fk_destino_visitante FOREIGN KEY (id_visitante) REFERENCES public.visitante(id_visitante) ON DELETE RESTRICT;


--
-- Name: error_validacion fk_error_validacion_campo; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.error_validacion
    ADD CONSTRAINT fk_error_validacion_campo FOREIGN KEY (id_campo_formulario) REFERENCES public.campo_formulario(codigo) ON DELETE SET NULL;


--
-- Name: error_validacion fk_error_validacion_regla; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.error_validacion
    ADD CONSTRAINT fk_error_validacion_regla FOREIGN KEY (id_regla_validacion) REFERENCES public.regla_validacion(campo) ON DELETE SET NULL;


--
-- Name: error_validacion fk_error_validacion_solicitud; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.error_validacion
    ADD CONSTRAINT fk_error_validacion_solicitud FOREIGN KEY (id_solicitud_registro) REFERENCES public.solicitud_registro(id_solicitud_registro) ON DELETE CASCADE;


--
-- Name: incidente_tecnico fk_incidente_tecnico_solicitud; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.incidente_tecnico
    ADD CONSTRAINT fk_incidente_tecnico_solicitud FOREIGN KEY (id_solicitud_registro) REFERENCES public.solicitud_registro(id_solicitud_registro) ON DELETE SET NULL;


--
-- Name: moderacion fk_moderacion_administrador; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.moderacion
    ADD CONSTRAINT fk_moderacion_administrador FOREIGN KEY (id_administrador) REFERENCES public.administrador(id_administrador) ON DELETE RESTRICT;


--
-- Name: moderacion fk_moderacion_estado; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.moderacion
    ADD CONSTRAINT fk_moderacion_estado FOREIGN KEY (id_estado_moderacion) REFERENCES public.estado_moderacion(id_estado) ON DELETE RESTRICT;


--
-- Name: moderacion fk_moderacion_motivo; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.moderacion
    ADD CONSTRAINT fk_moderacion_motivo FOREIGN KEY (id_motivo_rechazo) REFERENCES public.motivo_rechazo(id_motivo) ON DELETE RESTRICT;


--
-- Name: notificacion fk_notificacion_administrador; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notificacion
    ADD CONSTRAINT fk_notificacion_administrador FOREIGN KEY (id_administrador) REFERENCES public.administrador(id_administrador) ON DELETE CASCADE;


--
-- Name: notificacion fk_notificacion_visitante; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notificacion
    ADD CONSTRAINT fk_notificacion_visitante FOREIGN KEY (id_visitante) REFERENCES public.visitante(id_visitante) ON DELETE CASCADE;


--
-- Name: preferencia_visitante fk_preferencia_visitante_tipo_turismo; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.preferencia_visitante
    ADD CONSTRAINT fk_preferencia_visitante_tipo_turismo FOREIGN KEY (id_tipo_turismo) REFERENCES public.tipo_turismo(codigo) ON DELETE RESTRICT;


--
-- Name: preferencia_visitante fk_preferencia_visitante_visitante; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.preferencia_visitante
    ADD CONSTRAINT fk_preferencia_visitante_visitante FOREIGN KEY (id_visitante) REFERENCES public.visitante(id_visitante) ON DELETE CASCADE;


--
-- Name: publicacion fk_publicacion_destino; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.publicacion
    ADD CONSTRAINT fk_publicacion_destino FOREIGN KEY (id_destino) REFERENCES public.destino(id_destino) ON DELETE CASCADE;


--
-- Name: publicacion fk_publicacion_estado_moderacion; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.publicacion
    ADD CONSTRAINT fk_publicacion_estado_moderacion FOREIGN KEY (estado_moderacion) REFERENCES public.estado_moderacion(id_estado) ON DELETE RESTRICT;


--
-- Name: publicacion fk_publicacion_visitante; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.publicacion
    ADD CONSTRAINT fk_publicacion_visitante FOREIGN KEY (id_visitante) REFERENCES public.visitante(id_visitante) ON DELETE RESTRICT;


--
-- Name: regla_validacion fk_regla_validacion_campo; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.regla_validacion
    ADD CONSTRAINT fk_regla_validacion_campo FOREIGN KEY (campo) REFERENCES public.campo_formulario(codigo) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: reporte_comentario fk_reporte_comentario_comentario; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reporte_comentario
    ADD CONSTRAINT fk_reporte_comentario_comentario FOREIGN KEY (id_comentario) REFERENCES public.comentario(id_comentario) ON DELETE CASCADE;


--
-- Name: reporte_comentario fk_reporte_comentario_motivo; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reporte_comentario
    ADD CONSTRAINT fk_reporte_comentario_motivo FOREIGN KEY (id_motivo_rechazo) REFERENCES public.motivo_rechazo(id_motivo) ON DELETE RESTRICT;


--
-- Name: reporte_comentario fk_reporte_comentario_visitante; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reporte_comentario
    ADD CONSTRAINT fk_reporte_comentario_visitante FOREIGN KEY (id_visitante) REFERENCES public.visitante(id_visitante) ON DELETE RESTRICT;


--
-- Name: solicitud_operacion fk_solicitud_operacion_administrador; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.solicitud_operacion
    ADD CONSTRAINT fk_solicitud_operacion_administrador FOREIGN KEY (id_administrador) REFERENCES public.administrador(id_administrador) ON DELETE SET NULL;


--
-- Name: solicitud_operacion fk_solicitud_operacion_destino; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.solicitud_operacion
    ADD CONSTRAINT fk_solicitud_operacion_destino FOREIGN KEY (id_destino) REFERENCES public.destino(id_destino) ON DELETE CASCADE;


--
-- Name: solicitud_registro fk_solicitud_registro_estado; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.solicitud_registro
    ADD CONSTRAINT fk_solicitud_registro_estado FOREIGN KEY (id_estado_registro) REFERENCES public.estado_registro(codigo) ON DELETE RESTRICT;


--
-- Name: solicitud_registro fk_solicitud_registro_usuario; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.solicitud_registro
    ADD CONSTRAINT fk_solicitud_registro_usuario FOREIGN KEY (id_usuario) REFERENCES public.usuario(id_usuario) ON DELETE SET NULL;


--
-- Name: usuario fk_usuario_rol; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuario
    ADD CONSTRAINT fk_usuario_rol FOREIGN KEY (id_rol) REFERENCES public.rol(id_rol) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: visitante fk_visitante_tipo_turismo; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.visitante
    ADD CONSTRAINT fk_visitante_tipo_turismo FOREIGN KEY (id_tipo_turismo) REFERENCES public.tipo_turismo(codigo) ON DELETE RESTRICT;


--
-- Name: visitante fk_visitante_usuario; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.visitante
    ADD CONSTRAINT fk_visitante_usuario FOREIGN KEY (id_usuario) REFERENCES public.usuario(id_usuario) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict JOYVNRGRARiZ2UV5AOGcFxzXDAS63OVqagXica6pfC2c5FYN3WjjeOop10xp1oM

