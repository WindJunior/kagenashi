# Site do KAGENASHI

## Trocar a demo
1. Na página do repositório, abra **Releases** e clique em **Draft a new release**.
2. Em **Choose a tag**, digite a versão (por exemplo `demo-0.4`) e confirme em **Create new tag**.
3. Em **Release title**, escreva o nome que aparece no site (por exemplo `Demo 0.4`).
4. Arraste o `.zip` da demo para a caixa de arquivos.
5. Na descrição, escreva uma novidade por linha.
6. Clique em **Publish release**.

O botão, o tamanho, a data, as novidades e o código SHA-256 mudam sozinhos no site. Se a versão nova der problema, apague a release: o site volta para a anterior.

A pasta `demo/` guarda a demo 0.2.0, usada só enquanto não existe nenhuma release. Depois da primeira release, ela pode ser apagada.

## Mostrar o VirusTotal
1. Envie **o mesmo `.zip`** em https://www.virustotal.com.
2. Copie o endereço da página do resultado.
3. Edite a release e cole o endereço em uma linha da descrição, com o placar ao lado, como em `https://www.virustotal.com/gui/file/... 0/63`.

O destaque “Livre de vírus” só aparece com o placar em zero. Copie o número que está no relatório.

O site confere se o relatório é mesmo desse arquivo. Se for de outro, o link não aparece.
O arquivo enviado ao VirusTotal fica disponível para as empresas de segurança que usam o serviço.

## Feedback
O formulário do site envia pelo [Formspree](https://formspree.io/forms), e as mensagens chegam por e-mail e ficam na aba Submissions de lá.
O endereço do formulário fica em `feedback`, no `config.json`. Se ele ficar vazio, o site abre um relato nas **Issues** do GitHub, e quem manda precisa de conta.

## Mudar o resto
- `config.json`: Instagram, TikTok, YouTube, GOG e contato. O que estiver vazio não aparece.
- `site/index.html`: textos. `site/arte`, `site/som` e `site/video`: conteúdo.
- Ver no computador: `node montar.mjs --exemplo` e abrir a pasta `publicar` com um servidor local.

Nunca coloque o projeto do Godot neste repositório: ele é público.
