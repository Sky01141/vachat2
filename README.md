# VΛCHAT
VRMアバターで1対1通話するWebアプリ。

## ローカル起動
    npm install
    npm start
http://localhost:8000 を開く。

## Renderで公開
1. このフォルダの中身をGitHubリポジトリに置く
2. Renderで New → Blueprint → そのリポジトリを選ぶ

## Googleログイン(任意)
Google Cloud Consoleで「OAuth クライアントID(ウェブ)」を作り、承認済みのJavaScript生成元に公開URLと http://localhost:8000 (ローカルでは http://localhost も)を追加し、環境変数 GOOGLE_CLIENT_ID に設定する。
現状は表示名の反映のみ。

## TURN(任意)
つながらない回線がある場合は TURN_URL / TURN_USERNAME / TURN_CREDENTIAL を設定する。
これらの値はブラウザに配られるため、公開運用では期限付きの認証情報にすること。

## 未実装
モデル未共有時は相手を簡易アバターで表示。未実装: 3人以上、テキストチャット、手・体の追跡、クラウド保存、ルームのパスワード。
