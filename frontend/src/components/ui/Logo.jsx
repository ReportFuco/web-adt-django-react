import PropTypes from "prop-types";

const FRAME = "M68 72H1186V1199H68ZM104 109V1162.5H1150V109Z";
const REGISTERED = "M925 979.5A25 25 0 1 1 925 1029.5A25 25 0 1 1 925 979.5ZM925 984A20.5 20.5 0 1 0 925 1025A20.5 20.5 0 1 0 925 984ZM915 991.5H926.5A8.2 8.2 0 0 1 929.5 1007.3L935.5 1018H930.3L924.8 1008H919.6V1018H915ZM919.6 995.6V1004H926.2A4.2 4.2 0 0 0 926.2 995.6Z";
const LETTERS = [
  "M263 265H891.5L963.5 497H889L872.5 456H779L762.5 497H263ZM825.5 338L799 404H852Z",
  "M263 527H954V756H263ZM338 581.5V701H450A32 32 0 0 0 482 669V613.5A32 32 0 0 0 450 581.5Z",
  "M263 789H954V870H895V1031H819V870H778V1031H263Z",
];

/**
 * Logo ADT (DESIGN.md §8). Usa `currentColor`: toma el color del texto y
 * funciona igual en tema claro y oscuro. `framed` es la versión completa, con
 * marco y ®; sin él queda solo el símbolo, para tamaños chicos.
 * Sin `title` es decorativo. Archivos maestros: docs/assets/logo/.
 */
function Logo({ framed = false, title, className }) {
  return (
    <svg
      viewBox={framed ? "68 72 1118 1127" : "263 265 701 766"}
      fill="currentColor"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : "true"}
      className={className}
    >
      {framed && <path fillRule="evenodd" d={FRAME} />}
      {LETTERS.map((d) => (
        <path key={d} fillRule="evenodd" d={d} />
      ))}
      {framed && <path fillRule="evenodd" d={REGISTERED} />}
    </svg>
  );
}

Logo.propTypes = {
  framed: PropTypes.bool,
  title: PropTypes.string,
  className: PropTypes.string,
};

export default Logo;
