import {readFileSync, writeFileSync} from 'node:fs'
const read = file => readFileSync(new URL(file,import.meta.url),'utf8')
const result = read('full.html')
 .replace(/<link rel="stylesheet" href="([^"]+)">/g,(_,src)=>'<style>'+read(src)+'</style>')
 .replace(/<script src="([^"]+)"><\/script>/g,(_,src)=>'<script>'+read(src)+'</script>')
writeFileSync(process.argv[2] || 'Ember-24.html',result)
