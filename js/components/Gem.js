
import { randomNum } from "../utils/util.js";
const { Event, Handler, Tween, Ease } = Laya;

const frames = {"o":"#ffad33","b":"#43cfff","g":"#5fe58e","r":"#ff5565","p":"#c38aff"};
const tiles = {};
export default class Gem  extends Laya.Sprite {

    constructor() {
    	super();
    	this.size(80, 80);
    	this.pivot(40, 40);
    }

	
    reset() {
		this.alive = true;
		this.alpha = 1;
		this.scale(1,1);
    	const key = this.color;
        if (!tiles[key]) {
            const photo = Laya.loader.getRes("res/photos/" + key + ".jpg");
            const side = Math.min(photo.width, photo.height);
            tiles[key] = Laya.Texture.create(photo, Math.floor((photo.width-side)/2),
                Math.floor((photo.height-side)/2), side, side);
        }
        this.graphics.clear();
        this.graphics.drawRect(2, 2, 76, 76, frames[key]);
        this.graphics.drawTexture(tiles[key], 6, 6, 68, 68);
        this.visible = true;
    }

    kill() {
    	this.alive = false;
		Tween.to(this, { alpha: 0.8, scaleX: 1.2, scaleY: 1.2 }, 100, null, Handler.create(this, ()=> {
			this.visible = false;
		}));
    }

}