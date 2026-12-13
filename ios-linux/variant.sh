# Appvärdena för bygget i WSL (kopierat från mobilfabriken/ios-linux 2026-12-13; Santa Surfer har bara en variant).
#   . ios-linux/variant.sh [santa]     sätter VARIANT APPNAMN BUNDLE APPID NAMN SCHEMA
# APPNAMN = SwiftPM-produkten (körbara filen, modulen, ~/xt/<APPNAMN>, ~/xt/ut/<APPNAMN>.ipa).
# APPID = appens Apple ID i App Store Connect.
VARIANT=${1:-santa}
case "$VARIANT" in
  santa) APPNAMN=SantaSurfer; BUNDLE=io.eightbitcat.santasurfer; APPID=6846173985; NAMN="Santa Surfer"; SCHEMA=santasurfer ;;
  *) echo "okänd variant «$VARIANT» (bara santa)" >&2; return 1 2>/dev/null || exit 1 ;;
esac
export VARIANT APPNAMN BUNDLE APPID NAMN SCHEMA
