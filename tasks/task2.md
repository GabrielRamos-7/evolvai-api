# Template 

create route `PATCH /workout-plans/{id(uuid)}/days/{id(uuid)}/sessions/:id(uuid)`

## Description

It updates a specific workout session.

## Autenticação

- protected route
- User must be owner of work out plan

## Request

[Descreva os dados de entrada, por exemplo:]

```ts
interface Body {
  completedAt: string; // ISO String (2026-02-25T19:46:55.754Z)
}
```

```ts
interface Params {}
```

```ts
interface Query {}
```

## Response

[Descreva o retorno esperado e o status code, por exemplo:]

```ts
interface StatusCode200 {
  id: string;
  completedAt: string; // ISO STRING DATE (2026-02-25T19:46:55.754Z')
  startedAt: string; // ISO STRING DATE (2026-02-25T19:46:55.754Z')
}