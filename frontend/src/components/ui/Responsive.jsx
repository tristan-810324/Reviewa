// Magkaibang laman ayon sa laki ng screen: desktop, tablet (681 hanggang 1199px), at cellphone (680px pababa).
// Kung walang "tablet", ang pang-desktop ang ipapakita sa tablet; kung walang "mobile", ang pang-desktop din sa cellphone.
// Ang CSS (.only-* sa styles.css) ang nagpapakita ng tama.
export function Responsive({ desktop, tablet, mobile }) {
  const hideOn = `${tablet === undefined ? "" : "not-tablet"} ${mobile === undefined ? "" : "not-mobile"}`;
  return (
    <>
      <span className={`only-desktop ${hideOn}`}>{desktop}</span>
      {tablet === undefined ? null : <span className="only-tablet">{tablet}</span>}
      {mobile === undefined ? null : <span className="only-mobile">{mobile}</span>}
    </>
  );
}
