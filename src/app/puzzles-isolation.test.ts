/**
 * docs/design-constraints.md「独立区域 /puzzles」的机械守卫：
 * puzzles 是与主产品无关的静态区，不得引用主产品的设计系统资产。
 * 隔离一旦被打破（引 globals.css、主产品字体、主题脚本），约束文档里
 * "单独验证、不用主产品推断质量" 的前提就不成立——所以用测试钉住隔离本身。
 */
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { test } from 'node:test'

const puzzlesDir = join(import.meta.dirname, '../../public/puzzles')

const walk = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = join(dir, entry.name)
        return entry.isDirectory() ? walk(full) : [full]
    })

test('puzzles 区不引用主产品设计系统', () => {
    const forbidden = [/globals\.css/, /\/_next\//, /theme-switch/, /archivo/i, /fragment-mono/i, /noto-serif/i]
    const offenders: string[] = []
    for (const file of walk(puzzlesDir)) {
        if (!/\.(html|css|js|mjs)$/.test(file)) continue
        const src = readFileSync(file, 'utf8')
        for (const pattern of forbidden) {
            if (pattern.test(src)) offenders.push(`${relative(process.cwd(), file)}: ${pattern}`)
        }
    }
    assert.deepEqual(offenders, [], `puzzles 区引用了主产品资产：${offenders.join(', ')}`)
})

test('主产品源码不含指向 puzzles 的站内链接', () => {
    const srcFiles = walk(join(import.meta.dirname, '..')).filter((f) => /\.(tsx|ts)$/.test(f))
    const offenders: string[] = []
    for (const file of srcFiles) {
        const src = readFileSync(file, 'utf8')
        if (/href=["'`{]*(\/puzzles)/.test(src)) offenders.push(relative(process.cwd(), file))
    }
    assert.deepEqual(offenders, [], `主产品源码含指向 /puzzles 的链接：${offenders.join(', ')}`)
})
