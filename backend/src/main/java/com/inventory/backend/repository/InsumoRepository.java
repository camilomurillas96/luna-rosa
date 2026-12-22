package com.inventory.backend.repository;

import com.inventory.backend.entity.Insumo;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface InsumoRepository extends JpaRepository<Insumo, Long> {
    List<Insumo> findByActivoTrueOrderByNombreAsc();
    List<Insumo> findByActivoFalseOrderByNombreAsc();
}
