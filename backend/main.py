
from typing import Annotated
from datetime import datetime

from fastapi import Depends, FastAPI, HTTPException, status, Query
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from fastapi.middleware.cors import CORSMiddleware



from database import SessionLocal
from models import (
    ProductModel,
    CategoryModel,
    BrandModel,
    ProductVariantModel,
    StockMovementModel,
)


app = FastAPI(title="StockFlow API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://192.168.1.40:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Reusable validation rules
ProductName = Annotated[str, Field(min_length=2, max_length=100)]
ProductSKU = Annotated[str, Field(min_length=3, max_length=30)]
ProductPrice = Annotated[float, Field(gt=0)]
ProductQuantity = Annotated[int, Field(ge=0)]


# Request schema: data required to create a product
class ProductCreate(BaseModel):
    name: ProductName
    sku: ProductSKU
    price: ProductPrice
    quantity: ProductQuantity
    category_id: int | None = None
    brand_id: int | None = None

class CategoryCreate(BaseModel):
    name: Annotated[str, Field(min_length=2, max_length=100)]


class Category(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str


class BrandCreate(BaseModel):
    name: Annotated[str, Field(min_length=2, max_length=100)]


class Brand(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str


# Response schema: data returned by the API
class Product(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    sku: str
    price: float
    quantity: int
    category_id: int | None
    brand_id: int | None


# Request schema: fields that may be updated
class ProductUpdate(BaseModel):
    name: ProductName | None = None
    sku: ProductSKU | None = None
    price: ProductPrice | None = None
    quantity: ProductQuantity | None = None


class ProductVariantCreate(BaseModel):
    product_id: int = Field(gt=0)
    variant_name: Annotated[str, Field(min_length=1, max_length=100)]
    sku: ProductSKU
    price: ProductPrice
    quantity: ProductQuantity


class ProductVariant(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    product_id: int
    variant_name: str
    sku: str
    price: float
    quantity: int
    
class StockMovementCreate(BaseModel):
    quantity: Annotated[int, Field(gt=0)]
    note: Annotated[str | None, Field(max_length=255)] = None
    
class StockMovementResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    variant_id: int
    movement_type: str
    quantity: int
    note: str | None
    created_at: datetime



# Create a database session for each request
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


DatabaseSession = Annotated[Session, Depends(get_db)]


@app.get("/")
def home():
    return {"message": "Welcome to StockFlow!"}


@app.post(
    "/products",
    response_model=Product,
    status_code=status.HTTP_201_CREATED,
)
def create_product(
    product: ProductCreate,
    db: DatabaseSession,
):
    if product.category_id is not None:
     if db.get(CategoryModel, product.category_id) is None:
        raise HTTPException(
            status_code=404,
            detail="Category not found",
        )

     if product.brand_id is not None:
      if db.get(BrandModel, product.brand_id) is None:
        raise HTTPException(
            status_code=404,
            detail="Brand not found",
        )
    new_product = ProductModel(**product.model_dump())

    try:
        db.add(new_product)
        db.commit()
        db.refresh(new_product)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="A product with this SKU already exists",
        )

    return new_product





@app.get("/products", response_model=list[Product])
def list_products(
    db: DatabaseSession,
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=100),
    search: str | None = Query(default=None, min_length=1),
    category_id: int | None = Query(default=None, ge=1),
    brand_id: int | None = Query(default=None, ge=1),
):
    offset = (page - 1) * limit

    statement = select(ProductModel)

    # Search by name or SKU
    if search:
        search_term = f"%{search.strip()}%"

        statement = statement.where(
            ProductModel.name.ilike(search_term)
            | ProductModel.sku.ilike(search_term)
        )

    # Filter by category
    if category_id is not None:
        statement = statement.where(
            ProductModel.category_id == category_id
        )

    # Filter by brand
    if brand_id is not None:
        statement = statement.where(
            ProductModel.brand_id == brand_id
        )

    # Apply pagination
    statement = (
        statement
        .order_by(ProductModel.id)
        .offset(offset)
        .limit(limit)
    )

    return db.scalars(statement).all()


@app.patch("/products/{product_id}", response_model=Product)
def update_product(
    product_id: int,
    changes: ProductUpdate,
    db: DatabaseSession,
):
    product = db.get(ProductModel, product_id)

    if product is None:
        raise HTTPException(
            status_code=404,
            detail="Product not found",
        )

    updates = changes.model_dump(exclude_unset=True)

    if any(value is None for value in updates.values()):
        raise HTTPException(
            status_code=422,
            detail="Updated fields cannot be null",
        )

    for field, value in updates.items():
        setattr(product, field, value)

    try:
        db.commit()
        db.refresh(product)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="A product with this SKU already exists",
        )

    return product


@app.delete("/products/{product_id}")
def delete_product(product_id: int, db: DatabaseSession):
    product = db.get(ProductModel, product_id)

    if product is None:
        raise HTTPException(
            status_code=404,
            detail="Product not found",
        )

    db.delete(product)
    db.commit()

    return {"message": "Product deleted", "id": product_id}
# CATEGORY APIs

@app.post(
    "/categories",
    response_model=Category,
    status_code=status.HTTP_201_CREATED,
)
def create_category(category: CategoryCreate, db: DatabaseSession):
    new_category = CategoryModel(name=category.name)

    try:
        db.add(new_category)
        db.commit()
        db.refresh(new_category)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="This category already exists",
        )

    return new_category


@app.get("/categories", response_model=list[Category])
def list_categories(db: DatabaseSession):
    statement = select(CategoryModel).order_by(CategoryModel.id)
    return db.scalars(statement).all()


# BRAND APIs

@app.post(
    "/brands",
    response_model=Brand,
    status_code=status.HTTP_201_CREATED,
)
def create_brand(brand: BrandCreate, db: DatabaseSession):
    new_brand = BrandModel(name=brand.name)

    try:
        db.add(new_brand)
        db.commit()
        db.refresh(new_brand)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="This brand already exists",
        )

    return new_brand


@app.get("/brands", response_model=list[Brand])
def list_brands(db: DatabaseSession):
    statement = select(BrandModel).order_by(BrandModel.id)
    return db.scalars(statement).all()


@app.post(
    "/variants",
    response_model=ProductVariant,
    status_code=status.HTTP_201_CREATED,
)
def create_variant(
    variant: ProductVariantCreate,
    db: DatabaseSession,
):
    # Check whether the parent product exists
    product = db.get(ProductModel, variant.product_id)

    if product is None:
        raise HTTPException(
            status_code=404,
            detail="Product not found",
        )

    new_variant = ProductVariantModel(**variant.model_dump())

    try:
        db.add(new_variant)
        db.commit()
        db.refresh(new_variant)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="A variant with this SKU already exists",
        )

    return new_variant


@app.get("/variants", response_model=list[ProductVariant])
def list_variants(db: DatabaseSession):
    statement = select(ProductVariantModel).order_by(
        ProductVariantModel.id
    )
    return db.scalars(statement).all()
@app.get("/variants/low-stock", response_model=list[ProductVariant])
def get_low_stock_variants(
    threshold: int = Query(default=5, ge=0),
    db: DatabaseSession = None,
):
    statement = (
        select(ProductVariantModel)
        .where(ProductVariantModel.quantity <= threshold)
        .order_by(ProductVariantModel.quantity.asc())
    )

    return db.scalars(statement).all()


@app.get("/variants/{variant_id}", response_model=ProductVariant)
def get_variant(variant_id: int, db: DatabaseSession):
    variant = db.get(ProductVariantModel, variant_id)

    if variant is None:
        raise HTTPException(
            status_code=404,
            detail="Variant not found",
        )

    return variant


@app.post("/variants/{variant_id}/stock-in")
def stock_in(
    variant_id: int,
    movement: StockMovementCreate,
    db: DatabaseSession,
):
    # 1. Find the variant and lock its database row
    variant = db.scalar(
        select(ProductVariantModel)
        .where(ProductVariantModel.id == variant_id)
        .with_for_update()
    )

    # 2. Check whether the variant exists
    if variant is None:
        raise HTTPException(
            status_code=404,
            detail="Product variant not found",
        )

    try:
        # 3. Increase available stock
        variant.quantity += movement.quantity

        # 4. Create stock movement history
        new_movement = StockMovementModel(
            variant_id=variant_id,
            movement_type="IN",
            quantity=movement.quantity,
            note=movement.note,
        )

        db.add(new_movement)

        # 5. Save both changes together
        db.commit()

        db.refresh(variant)
        db.refresh(new_movement)

    except Exception:
        db.rollback()
        raise

    return {
        "message": "Stock received successfully",
        "variant_id": variant.id,
        "variant_name": variant.variant_name,
        "added_quantity": movement.quantity,
        "available_quantity": variant.quantity,
        "movement_id": new_movement.id,
    }

@app.post("/variants/{variant_id}/stock-out")
def stock_out(
    variant_id: int,
    movement: StockMovementCreate,
    db: DatabaseSession,
):
    # 1. Find and lock the variant
    variant = db.scalar(
        select(ProductVariantModel)
        .where(ProductVariantModel.id == variant_id)
        .with_for_update()
    )

    # 2. Check whether the variant exists
    if variant is None:
        raise HTTPException(
            status_code=404,
            detail="Product variant not found",
        )

    # 3. Check available stock
    if variant.quantity < movement.quantity:
        raise HTTPException(
            status_code=409,
            detail="Insufficient stock available",
        )

    try:
        # 4. Deduct stock
        variant.quantity -= movement.quantity

        # 5. Create movement history
        new_movement = StockMovementModel(
            variant_id=variant_id,
            movement_type="OUT",
            quantity=movement.quantity,
            note=movement.note,
        )

        db.add(new_movement)

        # 6. Save both changes together
        db.commit()

        db.refresh(variant)
        db.refresh(new_movement)

    except Exception:
        db.rollback()
        raise

    return {
        "message": "Stock sold successfully",
        "variant_id": variant.id,
        "variant_name": variant.variant_name,
        "sold_quantity": movement.quantity,
        "available_quantity": variant.quantity,
        "movement_id": new_movement.id,
    }


@app.get(
    "/variants/{variant_id}/movements",
    response_model=list[StockMovementResponse],
)
def get_stock_movements(
    variant_id: int,
    db: DatabaseSession,
):
    # Check whether the variant exists
    variant = db.get(ProductVariantModel, variant_id)

    if variant is None:
        raise HTTPException(
            status_code=404,
            detail="Product variant not found",
        )

    # Retrieve movement history
    statement = (
        select(StockMovementModel)
        .where(StockMovementModel.variant_id == variant_id)
        .order_by(
            StockMovementModel.created_at.desc(),
            StockMovementModel.id.desc(),
        )
    )

    return db.scalars(statement).all()






