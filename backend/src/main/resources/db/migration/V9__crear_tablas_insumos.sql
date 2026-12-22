CREATE TABLE insumo (
    id BIGSERIAL PRIMARY KEY,
    nombre VARCHAR(150) NOT NULL,
    descripcion VARCHAR(255),
    stock INT NOT NULL DEFAULT 0,
    costo_unitario DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    activo BOOLEAN NOT NULL DEFAULT TRUE
);

ALTER TABLE venta ADD COLUMN IF NOT EXISTS costo_insumos DECIMAL(10,2) NOT NULL DEFAULT 0.00;

CREATE TABLE venta_insumo (
    id BIGSERIAL PRIMARY KEY,
    venta_id BIGINT NOT NULL,
    insumo_id BIGINT NOT NULL,
    cantidad INT NOT NULL,
    costo_unitario DECIMAL(10,2) NOT NULL,
    subtotal DECIMAL(10,2) NOT NULL,
    CONSTRAINT fk_venta_insumo_venta FOREIGN KEY (venta_id) REFERENCES venta(id) ON DELETE CASCADE,
    CONSTRAINT fk_venta_insumo_insumo FOREIGN KEY (insumo_id) REFERENCES insumo(id)
);
