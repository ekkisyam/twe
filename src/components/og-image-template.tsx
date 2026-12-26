interface OgImageTemplateProps {
  title: string;
  type: string;
  difficulty: string | null;
  xp: string | null;
}

export function OgImageTemplate({
  title,
  type,
  difficulty,
  xp,
}: OgImageTemplateProps) {
  const titleSize = title.length > 110 ? 48 : title.length > 60 ? 60 : 72;
  return (
    <div
      style={{
        height: '100%',
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        backgroundColor: '#f4f0e8',
        color: '#1c1e1d',
        fontFamily: 'Instrument Sans',
        position: 'relative',
      }}
    >
      {/* Logo / Brand */}
      <div
        style={{
          position: 'absolute',
          top: 64,
          display: 'flex',
          alignItems: 'center',
          gap: 0,
          fontSize: 34,
          fontWeight: 700,
          letterSpacing: '-0.03em',
          color: '#1c1e1d',
        }}
      >
        <span>TestingWith</span>
        <span
          style={{
            display: 'flex',
            borderBottom: '4px solid #e65f3a',
            paddingBottom: 2,
          }}
        >
          Ekki
        </span>
      </div>

      {/* Badge / Type */}
      <div
        style={{
          display: 'flex',
          position: 'absolute',
          top: 140,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#fbf9f4',
          border: '1px solid #e4dfd5',
          borderRadius: 999,
          padding: '8px 24px',
          fontSize: 22,
          fontWeight: 600,
          letterSpacing: '0.06em',
          color: '#c2410c',
        }}
      >
        {type.toUpperCase()}
      </div>

      {/* Main Title */}
      <div
        style={{
          display: 'flex',
          position: 'absolute',
          top: 212,
          height: 252,
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          fontSize: titleSize,
          fontWeight: 700,
          lineHeight: 1.1,
          letterSpacing: '-0.03em',
          color: '#1c1e1d',
          width: 1040,
        }}
      >
        <div
          style={{
            display: 'block',
            width: '100%',
            maxHeight: titleSize * 3.3,
            lineClamp: 3,
            textOverflow: 'ellipsis',
            overflow: 'hidden',
            wordBreak: 'break-word',
          }}
        >
          {title}
        </div>
      </div>

      {/* Description or difficulty/xp */}
      <div
        style={{
          position: 'absolute',
          bottom: 64,
          height: 48,
          display: 'flex',
          alignItems: 'center',
          gap: 24,
        }}
      >
        {difficulty && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              padding: '8px 20px',
              borderRadius: 12,
              fontSize: 24,
              fontWeight: 600,
              backgroundColor: '#fbf9f4',
              color:
                difficulty === 'EASY'
                  ? '#1a6b56'
                  : difficulty === 'MEDIUM'
                    ? '#8a5d10'
                    : '#a6332b',
              border:
                difficulty === 'EASY'
                  ? '1px solid rgba(26, 107, 86, 0.3)'
                  : difficulty === 'MEDIUM'
                    ? '1px solid rgba(138, 93, 16, 0.3)'
                    : '1px solid rgba(166, 51, 43, 0.3)',
            }}
          >
            {difficulty}
          </div>
        )}

        {xp && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              fontSize: 26,
              fontWeight: 700,
              color: '#c2410c',
            }}
          >
            +{xp} XP
          </div>
        )}
      </div>
    </div>
  );
}
