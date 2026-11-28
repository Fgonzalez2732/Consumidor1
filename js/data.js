/* =========================================================
   Ahorro+ · data.js — catálogo y datos simulados
   Prototipo académico independiente. Productos, precios,
   sucursales y servicios son SIMULADOS.
   Funciona en el navegador (window.AHORRO_DATA) y en Node (require).
   ========================================================= */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.AHORRO_DATA = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const img = (id) => 'assets/img/productos/' + id + '.jpg';

  const categories = [
    { id: 'medicamentos', name: 'Medicamentos', icon: '💊', desc: 'Analgésicos, antialérgicos, malestar estomacal y más.' },
    { id: 'vitaminas', name: 'Vitaminas y suplementos', icon: '🍊', desc: 'Vitaminas, minerales y nutrición deportiva.' },
    { id: 'cuidado', name: 'Cuidado personal', icon: '🧴', desc: 'Higiene, piel y cuidado diario.' },
    { id: 'bebes', name: 'Bebés y mamá', icon: '🍼', desc: 'Pañales, toallitas y cuidado del bebé.' },
    { id: 'equipo', name: 'Equipo médico', icon: '🩺', desc: 'Termómetros, baumanómetros y glucómetros.' },
    { id: 'botiquin', name: 'Botiquín', icon: '🩹', desc: 'Material de curación y protección.' }
  ];

  // Precios simulados en MXN. "rx": requiere receta médica.
  const products = [
    { id: 'paracetamol', name: 'Paracetamol 500 mg', presentation: '20 tabletas', cat: 'medicamentos', price: 39, old: 49, rx: false, tags: ['paracetamol', 'analgesico', 'dolor', 'fiebre', 'tabletas'], desc: 'Analgésico y antipirético de venta libre. Lee la etiqueta y consulta a tu médico o farmacéutico.' },
    { id: 'ibuprofeno', name: 'Ibuprofeno 400 mg', presentation: '10 tabletas', cat: 'medicamentos', price: 45, old: 55, rx: false, tags: ['ibuprofeno', 'antiinflamatorio', 'analgesico', 'tabletas'], desc: 'Antiinflamatorio no esteroideo de venta libre. Lee la etiqueta antes de usarlo.' },
    { id: 'loratadina', name: 'Loratadina 10 mg', presentation: '10 tabletas', cat: 'medicamentos', price: 59, old: null, rx: false, tags: ['loratadina', 'antialergico', 'alergia', 'antihistaminico'], desc: 'Antihistamínico de venta libre. Consulta las indicaciones del empaque.' },
    { id: 'omeprazol', name: 'Omeprazol 20 mg', presentation: '14 cápsulas', cat: 'medicamentos', price: 69, old: 89, rx: false, tags: ['omeprazol', 'estomago', 'gastritis', 'acidez', 'capsulas'], desc: 'Inhibidor de la secreción ácida. Sigue las indicaciones del empaque o de tu médico.' },
    { id: 'ambroxol', name: 'Ambroxol jarabe', presentation: '120 ml', cat: 'medicamentos', price: 85, old: null, rx: false, tags: ['ambroxol', 'jarabe', 'tos', 'expectorante'], desc: 'Jarabe expectorante. Consulta la dosis en el empaque o con tu médico.' },
    { id: 'suero', name: 'Suero oral sabor coco', presentation: '625 ml', cat: 'medicamentos', price: 28, old: 34, rx: false, tags: ['suero', 'hidratacion', 'electrolitos', 'suero oral'], desc: 'Solución de rehidratación oral con electrolitos.' },
    { id: 'losartan', name: 'Losartán 50 mg', presentation: '30 tabletas', cat: 'medicamentos', price: 129, old: null, rx: true, tags: ['losartan', 'presion', 'hipertension', 'receta'], desc: 'Medicamento que requiere receta médica. Se verifica la receta al entregar o recoger.' },
    { id: 'vitamina-c', name: 'Vitamina C 1 g', presentation: '30 tabletas efervescentes', cat: 'vitaminas', price: 119, old: 149, rx: false, tags: ['vitamina c', 'vitamina', 'defensas', 'efervescente'], desc: 'Suplemento alimenticio. Este producto no es un medicamento.' },
    { id: 'multivitaminico', name: 'Multivitamínico', presentation: '60 tabletas', cat: 'vitaminas', price: 239, old: 299, rx: false, tags: ['multivitaminico', 'vitaminas', 'minerales'], desc: 'Suplemento con vitaminas y minerales. Este producto no es un medicamento.' },
    { id: 'omega3', name: 'Omega 3', presentation: '60 cápsulas', cat: 'vitaminas', price: 279, old: null, rx: false, tags: ['omega 3', 'omega', 'aceite de pescado'], desc: 'Suplemento de ácidos grasos. Este producto no es un medicamento.' },
    { id: 'magnesio', name: 'Citrato de magnesio', presentation: '90 cápsulas', cat: 'vitaminas', price: 199, old: 229, rx: false, tags: ['magnesio', 'citrato', 'minerales'], desc: 'Suplemento mineral. Este producto no es un medicamento.' },
    { id: 'proteina', name: 'Proteína whey vainilla', presentation: '900 g', cat: 'vitaminas', price: 649, old: 749, rx: false, tags: ['proteina', 'whey', 'gym', 'deporte'], desc: 'Suplemento proteico para deportistas. Este producto no es un medicamento.' },
    { id: 'gel', name: 'Gel antibacterial 70%', presentation: '500 ml', cat: 'cuidado', price: 59, old: 75, rx: false, tags: ['gel', 'antibacterial', 'manos', 'alcohol'], desc: 'Gel con 70% de alcohol para higiene de manos.' },
    { id: 'shampoo', name: 'Shampoo anticaspa', presentation: '400 ml', cat: 'cuidado', price: 95, old: null, rx: false, tags: ['shampoo', 'cabello', 'caspa'], desc: 'Shampoo para el control de la caspa.' },
    { id: 'crema', name: 'Crema hidratante corporal', presentation: '400 ml', cat: 'cuidado', price: 149, old: 179, rx: false, tags: ['crema', 'hidratante', 'piel'], desc: 'Hidratación diaria para piel normal a seca.' },
    { id: 'bloqueador', name: 'Protector solar FPS 50+', presentation: '50 ml', cat: 'cuidado', price: 219, old: 269, rx: false, tags: ['protector solar', 'bloqueador', 'fps', 'sol'], desc: 'Protección UVA/UVB de amplio espectro.' },
    { id: 'panales', name: 'Pañales etapa 3', presentation: '40 piezas', cat: 'bebes', price: 259, old: 299, rx: false, tags: ['panales', 'bebe', 'etapa 3'], desc: 'Pañales con cintura elástica y alta absorción.' },
    { id: 'toallitas', name: 'Toallitas húmedas', presentation: '80 piezas', cat: 'bebes', price: 49, old: null, rx: false, tags: ['toallitas', 'bebe', 'humedas'], desc: 'Toallitas sin alcohol para la piel del bebé.' },
    { id: 'termometro', name: 'Termómetro digital', presentation: '1 pieza', cat: 'equipo', price: 129, old: 159, rx: false, tags: ['termometro', 'temperatura', 'fiebre'], desc: 'Lectura en segundos y alarma de fin de medición.' },
    { id: 'baumanometro', name: 'Baumanómetro digital de brazo', presentation: '1 pieza', cat: 'equipo', price: 699, old: 849, rx: false, tags: ['baumanometro', 'presion', 'monitor'], desc: 'Monitor automático de presión arterial con memoria.' },
    { id: 'glucometro', name: 'Glucómetro + 10 tiras', presentation: 'Kit', cat: 'equipo', price: 549, old: null, rx: false, tags: ['glucometro', 'glucosa', 'diabetes', 'tiras'], desc: 'Kit de medición de glucosa con 10 tiras reactivas.' },
    { id: 'cubrebocas', name: 'Cubrebocas tricapa', presentation: '50 piezas', cat: 'botiquin', price: 89, old: 119, rx: false, tags: ['cubrebocas', 'mascarilla', 'proteccion'], desc: 'Cubrebocas desechable de tres capas.' },
    { id: 'curitas', name: 'Vendas adhesivas', presentation: '30 piezas', cat: 'botiquin', price: 39, old: null, rx: false, tags: ['curitas', 'vendas', 'heridas', 'botiquin'], desc: 'Vendas adhesivas de distintos tamaños.' },
    { id: 'alcohol', name: 'Alcohol etílico 70%', presentation: '500 ml', cat: 'botiquin', price: 45, old: null, rx: false, tags: ['alcohol', 'desinfectante', 'botiquin'], desc: 'Antiséptico de uso externo.' }
  ].map((p) => Object.assign(p, { img: img(p.id), off: p.old ? Math.round((1 - p.price / p.old) * 100) : 0 }));

  const services = [
    { id: 'consulta', name: 'Consulta médica general', price: 55, minutes: 20, mode: 'presencial', icon: '🩺', desc: 'Atención médica general en consultorio de sucursal.' },
    { id: 'teleconsulta', name: 'Teleconsulta por video', price: 99, minutes: 20, mode: 'en línea', icon: '💻', desc: 'Consulta médica por videollamada desde tu celular.' },
    { id: 'nutricion', name: 'Consulta de nutrición', price: 299, minutes: 40, mode: 'presencial', icon: '🥗', desc: 'Plan de alimentación con nutriólogo(a).' },
    { id: 'presion', name: 'Toma de presión arterial', price: 0, minutes: 10, mode: 'presencial', icon: '❤️', desc: 'Medición gratuita de presión arterial.' },
    { id: 'glucosa', name: 'Prueba de glucosa capilar', price: 35, minutes: 10, mode: 'presencial', icon: '🩸', desc: 'Medición rápida de glucosa en sangre capilar.' },
    { id: 'vacuna', name: 'Aplicación de vacuna contra influenza', price: 199, minutes: 15, mode: 'presencial', icon: '💉', desc: 'Aplicación de vacuna de temporada (sujeto a disponibilidad).' }
  ];

  const branches = [
    { id: 'roma', name: 'Ahorro+ Roma Norte', city: 'Ciudad de México', address: 'Av. Álvaro Obregón 120 (dirección simulada)', hours: 'Abierto 24 horas', open24: true },
    { id: 'coyoacan', name: 'Ahorro+ Coyoacán', city: 'Ciudad de México', address: 'Av. Miguel Ángel de Quevedo 450 (dirección simulada)', hours: 'Lun–Dom 7:00–23:00', open24: false },
    { id: 'polanco', name: 'Ahorro+ Polanco', city: 'Ciudad de México', address: 'Av. Presidente Masaryk 210 (dirección simulada)', hours: 'Abierto 24 horas', open24: true },
    { id: 'satelite', name: 'Ahorro+ Satélite', city: 'Naucalpan, Edomex', address: 'Circuito Centro Comercial 15 (dirección simulada)', hours: 'Lun–Dom 8:00–22:00', open24: false },
    { id: 'metepec', name: 'Ahorro+ Metepec', city: 'Metepec, Edomex', address: 'Av. Tecnológico 900 (dirección simulada)', hours: 'Lun–Dom 8:00–22:00', open24: false }
  ];

  const coupons = [
    { code: 'BIENVENIDA15', type: 'percent', value: 15, min: 0, desc: '15% de descuento en tu primer pedido.', firstOnly: true },
    { code: 'AHORRO10', type: 'percent', value: 10, min: 300, desc: '10% de descuento en compras desde $300.' },
    { code: 'ENVIOGRATIS', type: 'shipping', value: 0, min: 199, desc: 'Envío gratis en compras desde $199.' }
  ];

  const promotions = [
    { id: 'promo-vit', title: 'Semana de vitaminas', subtitle: 'Hasta 20% en vitaminas y suplementos', color: '#004B87', action: { type: 'category', value: 'vitaminas' }, img: img('multivitaminico') },
    { id: 'promo-bienvenida', title: '15% en tu primer pedido', subtitle: 'Usa el cupón BIENVENIDA15', color: '#D51E37', action: { type: 'coupon', value: 'BIENVENIDA15' }, img: img('paracetamol') },
    { id: 'promo-envio', title: 'Envío gratis desde $199', subtitle: 'Cupón ENVIOGRATIS · entrega en 60 min', color: '#003B71', action: { type: 'coupon', value: 'ENVIOGRATIS' }, img: img('gel') },
    { id: 'promo-presion', title: 'Toma de presión gratis', subtitle: 'Agenda en tu sucursal más cercana', color: '#0F8A7E', action: { type: 'service', value: 'presion' }, img: img('baumanometro') }
  ];

  const rewards = [
    { id: 'r-envio', name: 'Envío gratis', cost: 200, kind: 'shipping', desc: 'Un envío a domicilio sin costo.', icon: '🛵' },
    { id: 'r-50', name: '$50 de descuento', cost: 500, kind: 'fixed', value: 50, desc: 'Cupón de $50 en compras desde $250.', icon: '🎟️' },
    { id: 'r-consulta', name: 'Consulta general sin costo', cost: 600, kind: 'service', value: 'consulta', desc: 'Una consulta médica general gratis.', icon: '🩺' },
    { id: 'r-100', name: '$100 de descuento', cost: 900, kind: 'fixed', value: 100, desc: 'Cupón de $100 en compras desde $500.', icon: '💳' }
  ];

  const tiers = [
    { id: 'basico', name: 'Básico', min: 0, perk: '1 punto por cada $10' },
    { id: 'plus', name: 'Plus', min: 1000, perk: '1.25 puntos por cada $10 y envíos prioritarios' },
    { id: 'premium', name: 'Premium', min: 3000, perk: '1.5 puntos por cada $10 y teleconsulta mensual' }
  ];

  const delivery = [
    { id: 'express', name: 'Express a domicilio', eta: '45–60 min', price: 49, freeFrom: null, icon: '🛵' },
    { id: 'programado', name: 'Programado hoy', eta: 'Elige horario', price: 29, freeFrom: 399, icon: '📦' },
    { id: 'sucursal', name: 'Recoger en sucursal', eta: 'Listo en 30 min', price: 0, freeFrom: null, icon: '🏪' }
  ];

  const payments = [
    { id: 'efectivo', name: 'Efectivo al recibir' },
    { id: 'terminal', name: 'Tarjeta al recibir (terminal)' },
    { id: 'sucursal', name: 'Pago en sucursal' }
  ];

  return { categories, products, services, branches, coupons, promotions, rewards, tiers, delivery, payments,
    meta: { name: 'Ahorro+', slogan: 'Tu bienestar, todo en un solo lugar', prototype: true, currency: 'MXN', version: '1.0.0' } };
});
