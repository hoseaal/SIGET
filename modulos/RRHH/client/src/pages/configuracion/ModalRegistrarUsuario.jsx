import React, { useState, useEffect } from 'react';
import { Modal, Button, Form, Spinner } from 'react-bootstrap';

const initialForm = {
    nombres: '',
    apellidos: '',
    cedula_referencia: '',
    username: '',
    password: '',
    rol_id: '',
    modulo_id: ''
};

const ModalRegistrarUsuario = ({ show, handleClose, onSuccess }) => {
    const [formData, setFormData] = useState(initialForm);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState('');

    const [roles, setRoles] = useState([]);
    const [modulos, setModulos] = useState([]);
    const [loadingCatalogos, setLoadingCatalogos] = useState(false);

    useEffect(() => {
        if (!show) return;
        const fetchCatalogos = async () => {
            setLoadingCatalogos(true);
            try {
                const [resRoles, resModulos] = await Promise.all([
                    fetch('/api/rrhh/meta/roles'),
                    fetch('/api/rrhh/meta/modulos')
                ]);
                if (resRoles.ok) setRoles(await resRoles.json());
                if (resModulos.ok) {
                    const mods = await resModulos.json();
                    setModulos(mods);
                    if (mods.length > 0) {
                        setFormData((f) => ({ ...f, modulo_id: String(mods[0].modulo_id) }));
                    }
                }
            } catch (err) {
                console.error('Error cargando catálogos:', err);
            } finally {
                setLoadingCatalogos(false);
            }
        };
        fetchCatalogos();
    }, [show]);

    const onClose = () => {
        setFormData(initialForm);
        setError('');
        handleClose();
    };

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        setError('');
        try {
            const response = await fetch('/api/rrhh/user/registrar', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    username: formData.username,
                    password: formData.password,
                    nombres: formData.nombres,
                    apellidos: formData.apellidos,
                    cedula: formData.cedula_referencia || null,
                    rol_id: formData.rol_id,
                    modulo_id: formData.modulo_id
                })
            });
            const data = await response.json();
            if (response.ok) {
                onSuccess();
                onClose();
            } else {
                setError(data.error || 'Error al registrar usuario.');
            }
        } catch (err) {
            setError('Error de conexión.');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Modal show={show} onHide={onClose} size="lg" backdrop="static">
            <Modal.Header closeButton>
                <Modal.Title>Registrar Nuevo Usuario</Modal.Title>
            </Modal.Header>
            <Form onSubmit={handleSubmit}>
                <Modal.Body>
                    {error && <div className="alert alert-danger">{error}</div>}

                    <div className="row">
                        <div className="col-md-6 mb-3">
                            <Form.Group>
                                <Form.Label>Nombres</Form.Label>
                                <Form.Control
                                    type="text"
                                    name="nombres"
                                    required
                                    value={formData.nombres}
                                    onChange={handleChange}
                                />
                            </Form.Group>
                        </div>
                        <div className="col-md-6 mb-3">
                            <Form.Group>
                                <Form.Label>Apellidos</Form.Label>
                                <Form.Control
                                    type="text"
                                    name="apellidos"
                                    required
                                    value={formData.apellidos}
                                    onChange={handleChange}
                                />
                            </Form.Group>
                        </div>
                    </div>

                    <div className="row">
                        <div className="col-md-6 mb-3">
                            <Form.Group>
                                <Form.Label>Cédula (opcional)</Form.Label>
                                <Form.Control
                                    type="text"
                                    name="cedula_referencia"
                                    value={formData.cedula_referencia}
                                    onChange={handleChange}
                                />
                            </Form.Group>
                        </div>
                        <div className="col-md-6 mb-3">
                            <Form.Group>
                                <Form.Label>Username</Form.Label>
                                <Form.Control
                                    type="text"
                                    name="username"
                                    required
                                    value={formData.username}
                                    onChange={handleChange}
                                />
                            </Form.Group>
                        </div>
                    </div>

                    <div className="row">
                        <div className="col-md-6 mb-3">
                            <Form.Group>
                                <Form.Label>Contraseña</Form.Label>
                                <Form.Control
                                    type="password"
                                    name="password"
                                    required
                                    value={formData.password}
                                    onChange={handleChange}
                                />
                            </Form.Group>
                        </div>
                        <div className="col-md-6 mb-3">
                            <Form.Group>
                                <Form.Label>Rol del Sistema</Form.Label>
                                {loadingCatalogos ? (
                                    <div className="mt-1"><Spinner size="sm" className="me-2" />Cargando roles...</div>
                                ) : (
                                    <Form.Select name="rol_id" required value={formData.rol_id} onChange={handleChange}>
                                        <option value="">Seleccione un rol...</option>
                                        {roles.map((r) => (
                                            <option key={r.rol_id} value={r.rol_id}>{r.nombre_rol}</option>
                                        ))}
                                    </Form.Select>
                                )}
                            </Form.Group>
                        </div>
                    </div>

                    <div className="row">
                        <div className="col-md-6 mb-3">
                            <Form.Group>
                                <Form.Label>Módulo de Acceso</Form.Label>
                                {loadingCatalogos ? (
                                    <div className="mt-1"><Spinner size="sm" className="me-2" />Cargando módulos...</div>
                                ) : (
                                    <Form.Select name="modulo_id" required value={formData.modulo_id} onChange={handleChange}>
                                        <option value="">Seleccione un módulo...</option>
                                        {modulos.map((m) => (
                                            <option key={m.modulo_id} value={m.modulo_id}>{m.nombre_modulo}</option>
                                        ))}
                                    </Form.Select>
                                )}
                            </Form.Group>
                        </div>
                    </div>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={onClose}>Cancelar</Button>
                    <Button variant="primary" type="submit" disabled={isSubmitting}>
                        {isSubmitting ? <Spinner animation="border" size="sm" /> : 'Registrar Usuario'}
                    </Button>
                </Modal.Footer>
            </Form>
        </Modal>
    );
};

export default ModalRegistrarUsuario;
