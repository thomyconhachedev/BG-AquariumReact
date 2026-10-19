import { Link } from 'react-router-dom';
import './Home.css';

const CATEGORIES = [
  {
    icon: '🐠',
    title: 'Peces',
    desc: 'Especies tropicales, de agua dulce y marinas seleccionadas.',
    href: '/shop#categoria-dulce',
  },
  {
    icon: '🌿',
    title: 'Plantas',
    desc: 'Plantas naturales que oxigenan y decoran tu acuario.',
    href: '/shop#categoria-plantas',
  },
  {
    icon: '🛠️',
    title: 'Accesorios',
    desc: 'Filtros, iluminación, calentadores y kits de mantención.',
    href: '/shop#categoria-accesorios',
  },
  {
    icon: '🐚',
    title: 'Decoración',
    desc: 'Rocas, arena y elementos para crear paisajes únicos.',
    href: '/shop#categoria-decoracion',
  },
];

const FEATURES = [
  {
    icon: '💧',
    title: 'Especies saludables',
    desc: 'Trabajamos con criaderos responsables y cuarentena para cada ejemplar.',
  },
  {
    icon: '🚚',
    title: 'Envío seguro',
    desc: 'Embalaje especial que cuida la temperatura y el bienestar de tus peces.',
  },
  {
    icon: '🧑‍⚕️',
    title: 'Asesoría experta',
    desc: 'Te ayudamos a elegir, montar y mantener tu acuario paso a paso.',
  },
  {
    icon: '✅',
    title: 'Calidad garantizada',
    desc: 'Productos verificados y con garantía de satisfacción.',
  },
];

const STATS = [
  { value: '+500', label: 'Clientes felices' },
  { value: '+120', label: 'Especies disponibles' },
  { value: '6 años', label: 'De experiencia' },
];

const TESTIMONIALS = [
  {
    text: 'Compré mi primer betta y llegó perfecto de salud. Me acompañaron en todo el proceso de montaje. 100% recomendados.',
    author: '— Martín R.',
  },
  {
    text: 'Excelente atención y variedad. El envío fue súper seguro, mis peces llegaron con caja especial el mismo día.',
    author: '— Camila T.',
  },
  {
    text: 'Llevo años comprando plantas y accesorios acá. Siempre de buena calidad y a buen precio. Muy profesionales.',
    author: '— Rodrigo S.',
  },
];

function Home() {
  return (
    <div className="home">
      <section className="hero">
        <div className="container">
          <h1>BG Aquarium</h1>
          <p>
            Vive todo un ecosistema marino desde la comodidad de tu hogar. Peces, plantas y
            accesorios de la mejor calidad para construir el acuario de tus sueños.
          </p>
          <Link to="/shop" className="hero-cta">
            Explorar la tienda
          </Link>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <h2 className="section__title">Nuestra variedad</h2>
          <p className="section__sub">Todo lo que necesitas en un solo lugar</p>
          <div className="row row-cols-1 row-cols-sm-2 row-cols-lg-4 g-4 justify-content-center">
            {CATEGORIES.map((category) => (
              <div key={category.title} className="col">
                <Link to={category.href} className="category-card d-block h-100">
                  <div className="category-card__icon">{category.icon}</div>
                  <div className="category-card__title">{category.title}</div>
                  <div className="category-card__desc">{category.desc}</div>
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <h2 className="section__title">¿Por qué elegirnos?</h2>
          <p className="section__sub">Nos encanta el mundo acuático y lo ponemos a tu servicio</p>
          <div className="row row-cols-1 row-cols-md-2 row-cols-lg-4 g-4">
            {FEATURES.map((feature) => (
              <div key={feature.title} className="col">
                <div className="feature-card h-100">
                  <div className="feature-card__icon">{feature.icon}</div>
                  <div className="feature-card__title">{feature.title}</div>
                  <div className="feature-card__desc">{feature.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="nosotros">
        <div className="container">
          <h2 className="section__title">Nosotros</h2>
          <p className="section__sub">Quiénes somos y qué nos mueve</p>
          <div className="about">
            <p>
              BG Aquarium nació en 2020 a partir del cariño por los acuarios y la vida que hay
              dentro de ellos. Lo que comenzó como un pequeño proyecto familiar se convirtió en
              una tienda especializada que acompaña a acuaristas principiantes y expertos por
              igual.
            </p>
            <p>
              Nuestro equipo está formado por acuaristas apasionados que entienden que montar un
              acuario no es solo decorar, sino crear un ecosistema vivo. Por eso seleccionamos
              cada especie y cada producto pensando en su bienestar y en la facilidad de
              mantención para ti.
            </p>
            <p>
              Hoy, cientos de familias confían en nosotros para poblar y mantener sus peceras.
              Seguimos comprometidos con un objetivo simple: ayudarte a que tu acuario se vea
              hermoso, se mantenga sano y te traiga tranquilidad.
            </p>
            <div className="row row-cols-3 g-3 about__row">
              {STATS.map((stat) => (
                <div key={stat.label} className="col">
                  <div className="about__stat">
                    <strong>{stat.value}</strong>
                    <span>{stat.label}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="feedback">
        <div className="container">
          <h2 className="section__title">Lo que dicen nuestros clientes</h2>
          <p className="section__sub">Historias reales de acuaristas como tú</p>
          <div className="row row-cols-1 row-cols-md-3 g-4">
            {TESTIMONIALS.map((testimonial) => (
              <div key={testimonial.author} className="col">
                <div className="testimonial-card h-100">
                  <p>{`\u201C${testimonial.text}\u201D`}</p>
                  <div className="testimonial-card__author">{testimonial.author}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

export default Home;
