export function BanderaPais({ codigo, destacada = false }) {
    if (!codigo) return null;

    const anchura = destacada ? 160 : 40;
    return (
        <img
            className={destacada ? 'bandera-ficha' : undefined}
            src={`https://flagcdn.com/w${anchura}/${codigo.toLowerCase()}.png`}
            alt=""
            width={destacada ? 80 : 24}
            onError={evento => { evento.currentTarget.hidden = true; }}
        />
    );
}
