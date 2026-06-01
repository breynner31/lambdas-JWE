# JWE Encryption / Decryption — AWS Lambda

Proyecto de dos funciones AWS Lambda para encriptar y desencriptar payloads JSON usando el estándar **JWE (JSON Web Encryption)** con el algoritmo **RSA-OAEP + A256GCM**, desarrollado bajo la metodología **Spec-Driven Development (SDD)**.

## Arquitectura

```
         +-------------------+       +-------------------+
         |   jose-encryptor  |       |   jose-decryptor  |
         |                   |       |                   |
Payload  | RSA Public Key    | JWE   | RSA Private Key   | Payload
 JSON ──►│ + jose library    ├──────►│ + jose library    ├──► JSON
         | → JWE Token       |       | → Payload original|
         +-------------------+       +-------------------+
                 │                            │
                 └──────── Se ejecutan en AWS Lambda ────┘
```

## Lambdas

| Función | Propósito | Llave | Variable de entorno |
|---------|-----------|-------|---------------------|
| `jose-encryptor` | Recibe JSON, retorna JWE | Pública (`jose/rsa-public-key`) | `SECRET_NAME` |
| `jose-decryptor` | Recibe JWE, retorna JSON | Privada (`jose/rsa-private-key`) | `SECRET_NAME` |

## Estructura del proyecto

```
lambdas/
├── README.md                    ← Este archivo
├── .gitignore
├── jose-encryptor/
│   ├── README.md                ← Documentación en español
│   ├── .kiro/specs/             ← Spec-Driven Development: requerimientos, diseño, tareas
│   ├── evidence/                ← Capturas de pantalla (tests + funcionamiento)
│   ├── src/                     ← Código fuente
│   └── tests/                   ← Pruebas unitarias (48 tests, 97.61% cobertura)
├── jose-decryptor/
│   ├── README.md                ← Documentación en español
│   ├── .kiro/specs/             ← Spec-Driven Development: requerimientos, diseño, tareas
│   ├── evidence/                ← Capturas de pantalla (tests + funcionamiento)
│   ├── src/                     ← Código fuente
│   └── tests/                   ← Pruebas unitarias (53 tests, 95.53% cobertura)
```

## Tecnologías

- **Runtime:** Node.js 22.x (ESM)
- **Encriptación:** `jose` (RSA-OAEP + A256GCM)
- **AWS:** Lambda, Secrets Manager, CloudWatch, S3
- **Testing:** Jest (unitarias + property-based + integración)
- **Metodología:** Spec-Driven Development

## Prerrequisitos

- Node.js 22.x
- Cuenta AWS con credenciales configuradas
- AWS CLI

## Despliegue en AWS

Las lambdas ya están desplegadas en `us-east-1`:

- `jose-encryptor` — `arn:aws:lambda:us-east-1:058009633413:function:jose-encryptor`
- `jose-decryptor` — `arn:aws:lambda:us-east-1:058009633413:function:jose-decryptor`

### Variables de entorno

| Variable | Valor |
|----------|-------|
| `SECRET_NAME` (encryptor) | `jose/rsa-public-key` |
| `SECRET_NAME` (decryptor) | `jose/rsa-private-key` |

## Cómo probar

### Desde AWS CLI

```powershell
# 1. Encriptar
aws lambda invoke --function-name jose-encryptor --cli-binary-format raw-in-base64-out --payload '{"userId":"12345","email":"user@example.com"}' response.json

# 2. Tomar el JWE del response.json y desencriptar
aws lambda invoke --function-name jose-decryptor --cli-binary-format raw-in-base64-out --payload '{"jwe":"<JWE_TOKEN>"}' response.json
```

### Desde la consola AWS

1. Lambda → `jose-encryptor` → Test → ingresar JSON payload → obtener JWE
2. Lambda → `jose-decryptor` → Test → pegar JWE en `{"jwe":"..."}` → obtener payload original

### Tests locales

```powershell
cd jose-encryptor
npm test

cd jose-decryptor
npm test
```

## Evidencia

Las capturas de pantalla del funcionamiento y resultados de tests están en las carpetas `evidence/` de cada lambda.

- [`jose-encryptor/evidence/`](jose-encryptor/evidence/)
- [`jose-decryptor/evidence/`](jose-decryptor/evidence/)

## Spec-Driven Development

Cada lambda tiene su propio directorio `.kiro/specs/` con los artefactos del proceso SDD:

- `requirements.md` — Requerimientos funcionales y no funcionales
- `design.md` — Arquitectura y diseño de módulos
- `tasks.md` — Desglose de tareas y seguimiento

## Entregables

- [x] Código fuente completo con ambas lambdas
- [x] Specs por lambda (`.kiro/specs/`)
- [x] Pruebas unitarias (happy path + casos de error)
- [x] README con imágenes de evidencia
- [x] Lambdas desplegadas en AWS
- [x] Par de llaves RSA generadas (privada no incluida en el repo)
