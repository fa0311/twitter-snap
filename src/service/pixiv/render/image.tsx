import split from 'graphemesplit'
import {HTMLElement, type Node, parse} from 'node-html-parser'
import type {CSSProperties} from 'react'

import type {SnapRenderColorUtils} from '../../../utils/render.js'
import {splitLineBreak} from '../../../utils/text.js'
import type {PixivData} from '../type.js'

// The dark ones are the colors of pixiv's own dark theme
const getColors = (dark: boolean) =>
  dark ? {title: '#f5f5f5', text: '#d6d6d6', link: '#669fc2'} : {title: '#000000', text: '#474747', link: '#3d7699'}

const renderCaption = (html: string, {element}: SnapRenderColorUtils, colors: ReturnType<typeof getColors>) => {
  const lines: {char: string; style: CSSProperties}[][] = [[]]

  const walk = (node: Node, style: CSSProperties) => {
    if (!(node instanceof HTMLElement)) {
      lines.at(-1)!.push(...split(node.text).map((char) => ({char, style})))
    } else if (node.tagName === 'BR') {
      lines.push([])
    } else {
      const childStyle = {
        ...style,
        ...(node.tagName === 'A' && {color: colors.link}),
        ...(node.tagName === 'STRONG' && {fontWeight: 'bold'}),
      }
      for (const child of node.childNodes) walk(child, childStyle)
    }
  }

  walk(parse(html), {})

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        color: colors.text,
        fontSize: element.applyScale(12),
      }}
    >
      {lines.map((line, index) => (
        <div key={index} style={{display: 'flex', flexWrap: 'wrap', minHeight: element.applyScale(18)}}>
          {splitLineBreak(line).map((unit, index) => (
            <span key={index} style={{display: 'flex', flexWrap: 'wrap', maxWidth: '100%'}}>
              {unit.map(({char, style}, index) => (
                <span key={index} style={{whiteSpace: 'pre', ...style}}>
                  {char}
                </span>
              ))}
            </span>
          ))}
        </div>
      ))}
    </div>
  )
}

export const pixivRender = async (data: PixivData, utils: SnapRenderColorUtils) => {
  const margin: number = 30
  const padding: number = 12
  const colors = getColors(utils.element.getDark())
  const rawAssetsUrl = 'https://raw.githubusercontent.com/fa0311/twitter-snap-core/main/assets'

  const imageList = await Promise.all(
    data.illust.map(async (item) => {
      const image = await fetch(item.urls.original, {
        headers: {
          referer: 'https://www.pixiv.net/',
        },
      })
      const type = image.headers.get('content-type')
      const base64 = Buffer.from(await image.arrayBuffer()).toString('base64')
      return `data:${type};base64,${base64}`
    }),
  )

  const userImage = await (async () => {
    const image = await fetch(data.meta.user.imageBig, {
      headers: {
        referer: 'https://www.pixiv.net/',
      },
    })
    const type = image.headers.get('content-type')
    const base64 = Buffer.from(await image.arrayBuffer()).toString('base64')
    return `data:${type};base64,${base64}`
  })()

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        width: '100%',
        height: '100%',
        padding: utils.element.applyScale(margin),
        background: utils.element.getGradient(),
      }}
    >
      <div
        style={{
          width: '100%',
          background: utils.element.getDark() ? '#000000' : '#ffffff',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: utils.element.applyScale(10),
          padding: utils.element.applyScale(padding),
          gap: utils.element.applyScale(4),
          boxShadow: utils.element.getBoxShadow(),
        }}
      >
        {imageList.map((item, index) => {
          return <img key={index} src={item.toString()} style={{width: '100%'}} />
        })}
        <p
          style={{
            color: colors.title,
            fontSize: utils.element.applyScale(16),
            fontWeight: 'bold',
            margin: utils.element.applyScales([4, 0]),
          }}
        >
          {data.meta.illust.illustTitle}
        </p>
        {renderCaption(data.meta.illust.description, utils, colors)}
        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            flexWrap: 'wrap',
            margin: utils.element.applyScales([4, 0]),
            gap: utils.element.applyScale(4),
          }}
        >
          {data.meta.illust.xRestrict === 1 && (
            <p
              style={{
                color: '#ff0000',
                fontWeight: 'bold',
                fontSize: utils.element.applyScale(12),
                margin: 0,
              }}
            >
              {'R-18'}
            </p>
          )}

          {data.meta.illust.isOriginal && (
            <p
              style={{
                color: colors.link,
                fontWeight: 'bold',
                fontSize: utils.element.applyScale(12),
                margin: 0,
              }}
            >
              {'Original'}
            </p>
          )}

          {data.meta.illust.tags?.tags
            ?.filter((item) => item.tag !== 'R-18')
            ?.map((item, index) => {
              return (
                <p
                  key={index}
                  style={{
                    color: colors.link,
                    fontWeight: item.tag === 'R-18' ? 'bold' : 'normal',
                    fontSize: utils.element.applyScale(12),
                    margin: 0,
                  }}
                >
                  {`#${item.tag}`}
                </p>
              )
            })}
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
          }}
        >
          <img
            src={`${rawAssetsUrl}/pixiv/likes.png`}
            style={{
              width: utils.element.applyScale(12),
              margin: 0,
            }}
          />
          <p
            style={{
              color: '#858585',
              fontSize: utils.element.applyScale(12),
              margin: utils.element.applyScales([0, 16, 0, 4]),
            }}
          >
            {data.meta.illust.likeCount.toString().replaceAll(/\B(?=(\d{3})+(?!\d))/g, ',')}
          </p>
          <img
            src={`${rawAssetsUrl}/pixiv/views.png`}
            style={{
              width: utils.element.applyScale(12),
              margin: 0,
            }}
          />
          <p
            style={{
              color: '#858585',
              fontSize: utils.element.applyScale(12),
              margin: utils.element.applyScales([0, 16, 0, 4]),
            }}
          >
            {data.meta.illust.bookmarkCount.toString().replaceAll(/\B(?=(\d{3})+(?!\d))/g, ',')}
          </p>

          <img
            src={`${rawAssetsUrl}/pixiv/bookmarks.png`}
            style={{
              width: utils.element.applyScale(12),
              margin: 0,
            }}
          />
          <p
            style={{
              color: '#858585',
              fontSize: utils.element.applyScale(12),
              margin: utils.element.applyScales([0, 16, 0, 4]),
            }}
          >
            {data.meta.illust.viewCount.toString().replaceAll(/\B(?=(\d{3})+(?!\d))/g, ',')}
          </p>
        </div>

        <p
          style={{
            color: '#858585',
            fontSize: utils.element.applyScale(12),
            margin: utils.element.applyScales([4, 0]),
          }}
        >
          {new Date(data.meta.illust.createDate).toLocaleString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: 'numeric',
            minute: 'numeric',
            hour12: true,
          })}
        </p>

        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            margin: utils.element.applyScales([4, 0, 4, 4]),
          }}
        >
          <img
            alt="User Icon"
            src={userImage}
            style={{
              width: utils.element.applyScale(40),
              height: utils.element.applyScale(40),
              borderRadius: '50%',
              margin: utils.element.applyScales([0, 8, 0, 0]),
            }}
          />

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
            }}
          >
            <p
              style={{
                color: colors.text,
                fontWeight: 'bold',
                margin: utils.element.applyScale(4),
                fontSize: utils.element.applyScale(12),
              }}
            >
              {data.meta.illust.userName}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
