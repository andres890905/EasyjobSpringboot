package com.easyjob.easyjob.Repository;

import com.easyjob.easyjob.Model.Documento;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface DocumentoRepository extends JpaRepository<Documento, Integer> {

    List<Documento> findByUsuario_Idusuarios(Long idUsuario);

}
