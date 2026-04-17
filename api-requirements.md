# Atelier Dashboard API Requirements

This document defines the required backend APIs for the Atelier boutique dashboard. The current app is frontend-only with dummy data, but these APIs describe the future backend contract needed to support the same actions.

## Base API

- Base path: `/api`
- Request/response format: JSON
- Authentication: Bearer token after login
- Roles:
  - `cms_admin`: manages all stores and sees global analytics
  - `store_admin`: manages only their assigned store data

## Auth and Login Scenario

### Login

`POST /api/auth/login`

Authenticates a fixed or real user and returns the user profile plus an access token.

#### Request body

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `email` | string | Yes | User email address |
| `password` | string | Yes | User password |

#### Example request

```json
{
  "email": "store@demo.com",
  "password": "password123"
}
```

#### Success response

```json
{
  "user": {
    "id": "user-store",
    "email": "store@demo.com",
    "name": "Store Admin",
    "role": "store_admin",
    "storeId": "store-downtown",
    "createdAt": "2026-04-17T00:00:00.000Z"
  },
  "token": "jwt-or-session-token"
}
```

#### Error responses

| Status | Reason |
| --- | --- |
| `400` | Missing or invalid email/password |
| `401` | Invalid login credentials |

### Logout

`POST /api/auth/logout`

Invalidates the current session or token.

#### Headers

| Header | Required | Description |
| --- | --- | --- |
| `Authorization: Bearer <token>` | Yes | Current user token |

#### Success response

```json
{
  "message": "Logged out"
}
```

### Get Current User

`GET /api/auth/me`

Returns the authenticated user profile.

#### Success response

```json
{
  "id": "user-store",
  "email": "store@demo.com",
  "name": "Store Admin",
  "role": "store_admin",
  "storeId": "store-downtown",
  "createdAt": "2026-04-17T00:00:00.000Z"
}
```

## Authorization Guard Rules

Every protected endpoint must read the authenticated user from the token/session.

### CMS Admin Guard

A `cms_admin` can:

- Access global analytics
- List all stores
- Create, update, delete, activate, and deactivate stores
- Access any store by `storeId`

### Store Admin Guard

A `store_admin` can:

- Access only their assigned store
- Manage only categories and products where `storeId === authenticatedUser.storeId`
- View only analytics for their assigned store

### Store Admin Store Data Guard

For any endpoint with a `storeId` path or query parameter:

1. Read `authenticatedUser.storeId` from the token/session.
2. If `authenticatedUser.role === "cms_admin"`, allow the request.
3. If `authenticatedUser.role === "store_admin"`, compare requested `storeId` with `authenticatedUser.storeId`.
4. If they match, allow the request.
5. If they do not match, return `403 Forbidden`.

#### Guard example

```ts
function canAccessStore(user, requestedStoreId) {
  if (user.role === "cms_admin") return true;
  if (user.role === "store_admin") return user.storeId === requestedStoreId;
  return false;
}
```

#### Guard failure response

```json
{
  "error": {
    "message": "You do not have access to this store"
  }
}
```

## Shared Models

### User

| Field | Type | Description |
| --- | --- | --- |
| `id` | string | User ID |
| `email` | string | User email |
| `name` | string | User display name |
| `role` | `cms_admin` or `store_admin` | User role |
| `storeId` | string or null | Assigned store for store admins; null for CMS admins |
| `createdAt` | string | ISO date |

### Store

| Field | Type | Description |
| --- | --- | --- |
| `id` | string | Store ID |
| `name` | string | Store name |
| `location` | string | Store location |
| `contactEmail` | string | Store contact email |
| `status` | `active` or `inactive` | Store status |
| `createdAt` | string | ISO date |
| `updatedAt` | string | ISO date |

### Category

| Field | Type | Description |
| --- | --- | --- |
| `id` | string | Category ID |
| `storeId` | string | Owner store ID |
| `name` | string | Category name |
| `description` | string | Category description |
| `icon` | string | Category icon or label |
| `sortOrder` | number | Display order |
| `createdAt` | string | ISO date |
| `updatedAt` | string | ISO date |

### Product

| Field | Type | Description |
| --- | --- | --- |
| `id` | string | Product ID |
| `storeId` | string | Owner store ID |
| `categoryId` | string | Category ID |
| `name` | string | Product name |
| `price` | number | Purchase price |
| `rentalPrice` | number | Rental price |
| `sizes` | string[] | Available sizes |
| `description` | string | Product description |
| `images` | string[] | Image URLs |
| `status` | `available`, `rented`, or `maintenance` | Product status |
| `createdAt` | string | ISO date |
| `updatedAt` | string | ISO date |

## Store Management APIs

CMS admin only, except read access can be reused internally where allowed by the store guard.

### List Stores

`GET /api/stores`

#### Query parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `page` | number | No | Page number, default `1` |
| `limit` | number | No | Items per page, default `10` |
| `search` | string | No | Search by store name or location |
| `status` | `active` or `inactive` | No | Filter by status |

#### Success response

```json
{
  "data": [
    {
      "id": "store-downtown",
      "name": "Atelier Downtown",
      "location": "Dubai Mall",
      "contactEmail": "store@demo.com",
      "status": "active",
      "createdAt": "2026-04-17T00:00:00.000Z",
      "updatedAt": "2026-04-17T00:00:00.000Z"
    }
  ],
  "total": 1,
  "page": 1,
  "limit": 10
}
```

### Create Store

`POST /api/stores`

#### Request body

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `name` | string | Yes | Store name |
| `location` | string | Yes | Store location |
| `contactEmail` | string | Yes | Store email |
| `status` | `active` or `inactive` | Yes | Store status |

### Update Store

`PATCH /api/stores/{storeId}`

#### Path parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `storeId` | string | Yes | Store ID |

#### Request body

All fields are optional.

| Parameter | Type | Description |
| --- | --- | --- |
| `name` | string | Store name |
| `location` | string | Store location |
| `contactEmail` | string | Store email |
| `status` | `active` or `inactive` | Store status |

### Update Store Status

`PATCH /api/stores/{storeId}/status`

#### Request body

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `status` | `active` or `inactive` | Yes | New store status |

### Delete Store

`DELETE /api/stores/{storeId}`

Deletes a store and its dependent category/product records, or prevents deletion if business rules require preserving history.

## Global Analytics APIs

CMS admin only.

### Get Global Analytics Summary

`GET /api/analytics/global`

#### Query parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `startDate` | string | No | ISO date filter start |
| `endDate` | string | No | ISO date filter end |

#### Success response

```json
{
  "totalRevenue": 31200,
  "totalStores": 3,
  "activeStores": 2,
  "activeProducts": 4,
  "rentalPurchaseRatio": 1.75
}
```

### Get Global Monthly Trends

`GET /api/analytics/global/monthly-trends`

#### Success response

```json
[
  {
    "month": "Apr",
    "revenue": 31200
  }
]
```

### Get Top Stores

`GET /api/analytics/global/top-stores`

#### Success response

```json
[
  {
    "storeId": "store-downtown",
    "storeName": "Atelier Downtown",
    "revenue": 18400
  }
]
```

## Store Analytics APIs

CMS admin can access any store. Store admin can access only their assigned store.

### Get Store Analytics Summary

`GET /api/stores/{storeId}/analytics`

#### Path parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `storeId` | string | Yes | Store ID |

#### Success response

```json
{
  "totalDresses": 25,
  "totalCategories": 4,
  "rentalRequests": 12,
  "pendingRequests": 5,
  "availableCount": 18,
  "rentedCount": 6,
  "totalRevenue": 18400
}
```

### Get Category Distribution

`GET /api/stores/{storeId}/analytics/category-distribution`

#### Success response

```json
[
  {
    "categoryId": "cat-evening",
    "categoryName": "Evening Dresses",
    "productCount": 10,
    "percentage": 40
  }
]
```

### Get Inventory Status

`GET /api/stores/{storeId}/analytics/inventory-status`

#### Success response

```json
{
  "available": 18,
  "rented": 6,
  "maintenance": 1
}
```

## Category Management APIs

CMS admin can access any store. Store admin can manage only categories where `storeId` equals their assigned store.

### List Categories

`GET /api/stores/{storeId}/categories`

#### Query parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `sortOrder` | string | No | Optional sort direction or sort key |

### Create Category

`POST /api/stores/{storeId}/categories`

#### Request body

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `name` | string | Yes | Category name |
| `description` | string | No | Category description |
| `icon` | string | No | Category icon or label |
| `sortOrder` | number | Yes | Display order |

### Update Category

`PATCH /api/stores/{storeId}/categories/{categoryId}`

#### Path parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `storeId` | string | Yes | Store ID |
| `categoryId` | string | Yes | Category ID |

#### Request body

All fields are optional.

| Parameter | Type | Description |
| --- | --- | --- |
| `name` | string | Category name |
| `description` | string | Category description |
| `icon` | string | Category icon or label |
| `sortOrder` | number | Display order |

### Delete Category

`DELETE /api/stores/{storeId}/categories/{categoryId}`

Deletes the category. Backend must decide whether to also delete products in this category or block deletion while products exist.

## Product Management APIs

CMS admin can access any store. Store admin can manage only products where `storeId` equals their assigned store.

### List Products

`GET /api/stores/{storeId}/products`

#### Query parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `page` | number | No | Page number, default `1` |
| `limit` | number | No | Items per page, default `10` |
| `search` | string | No | Search by product name |
| `categoryId` | string | No | Filter by category |
| `status` | `available`, `rented`, or `maintenance` | No | Filter by product status |

### Create Product

`POST /api/stores/{storeId}/products`

#### Request body

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `categoryId` | string | Yes | Category ID |
| `name` | string | Yes | Product name |
| `price` | number | Yes | Purchase price |
| `rentalPrice` | number | Yes | Rental price |
| `sizes` | string[] | No | Size list |
| `description` | string | No | Product description |
| `images` | string[] | No | Image URLs |
| `status` | `available`, `rented`, or `maintenance` | Yes | Product status |

### Update Product

`PATCH /api/stores/{storeId}/products/{productId}`

#### Path parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `storeId` | string | Yes | Store ID |
| `productId` | string | Yes | Product ID |

#### Request body

All fields are optional.

| Parameter | Type | Description |
| --- | --- | --- |
| `categoryId` | string | Category ID |
| `name` | string | Product name |
| `price` | number | Purchase price |
| `rentalPrice` | number | Rental price |
| `sizes` | string[] | Size list |
| `description` | string | Product description |
| `images` | string[] | Image URLs |
| `status` | `available`, `rented`, or `maintenance` | Product status |

### Update Product Status

`PATCH /api/stores/{storeId}/products/{productId}/status`

#### Request body

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `status` | `available`, `rented`, or `maintenance` | Yes | New product status |

### Delete Product

`DELETE /api/stores/{storeId}/products/{productId}`

Deletes a product from the store inventory.

## Required Error Format

All backend errors should use the same response shape.

```json
{
  "error": {
    "message": "Human readable error message"
  }
}
```

## Common Status Codes

| Status | Meaning |
| --- | --- |
| `200` | Successful read or update |
| `201` | Successful create |
| `204` | Successful delete with no response body |
| `400` | Invalid request parameters or body |
| `401` | Not authenticated |
| `403` | Authenticated but not allowed |
| `404` | Resource not found |
| `409` | Business conflict, such as duplicate email or invalid relation |
| `500` | Server error |

## Permission Matrix

| Service | CMS Admin | Store Admin |
| --- | --- | --- |
| Login/logout | Yes | Yes |
| Global analytics | Yes | No |
| List all stores | Yes | No |
| Create/update/delete stores | Yes | No |
| Store analytics | Any store | Own store only |
| Categories | Any store | Own store only |
| Products | Any store | Own store only |

## Store Admin Security Requirement

The backend must never trust a `storeId` sent by a store admin without checking it against the authenticated user. Even if the frontend hides other stores, the backend must still enforce this rule on every request.
