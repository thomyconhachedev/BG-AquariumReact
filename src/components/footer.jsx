import './footer.css';

const CONTACT_EMAILS = [
  "th.martinezb@duocuc.cl",
  "si.verdejo@duocuc.cl",
  "sa.garciahuidobro@duocuc.cl",
];

export function FooterComponent() {
  return (
    <footer className="footer" id="contacto">
      <p>&copy; 2026 BG Aquarium. Todos los derechos reservados.</p>
      <nav className="footer-links">
        {CONTACT_EMAILS.map((email) => (
          <a key={email} href={`mailto:${email}`}>
            {email}
          </a>
        ))}
      </nav>
    </footer>
  );
}
